import { Router } from 'express';
import { OrderStatus, Prisma, Role } from '@prisma/client';
import { z } from 'zod';
import { env } from '../config/env';
import { createPixPayment, createCheckoutPreference } from '../lib/mercadopago';
import { prisma } from '../lib/prisma';
import { requireAdmin, requireAuth } from '../middlewares/auth';
import { AppError } from '../middlewares/errorHandler';

const router = Router();

const createOrderSchema = z.object({
  addressId: z.string().min(1, 'Endereço de entrega é obrigatório.'),
  paymentMethod: z.enum(['PIX', 'CREDIT_CARD', 'DEBIT_CARD']).default('PIX'),
  couponCode: z.string().optional().nullable(),
  items: z
    .array(
      z.object({
        productVariantId: z.string().min(1),
        quantity: z.number().int().positive('Quantidade deve ser maior que zero.'),
      })
    )
    .min(1, 'O pedido deve conter ao menos um item.'),
});

const updateStatusSchema = z.object({
  status: z.nativeEnum(OrderStatus).optional(),
  trackingCode: z.string().optional().nullable(),
});

const orderInclude = {
  user: {
    select: { id: true, name: true, email: true, phone: true, cpf: true },
  },
  address: true,
  coupon: {
    select: { id: true, code: true, discountPercent: true },
  },
  items: {
    include: {
      variant: {
        include: {
          product: {
            include: {
              images: { orderBy: [{ isMain: 'desc' as const }, { sortOrder: 'asc' as const }], take: 1 },
            },
          },
        },
      },
    },
  },
};

router.post('/validate-coupon', async (req, res, next) => {
  try {
    const code = String(req.body?.code || '').trim().toUpperCase();
    if (!code) {
      throw new AppError('Informe um código de cupom.', 400);
    }

    const coupon = await prisma.coupon.findUnique({ where: { code } });
    if (!coupon || !coupon.active) {
      throw new AppError('Cupom inválido ou inativo.', 404);
    }
    if (coupon.expiresAt && coupon.expiresAt < new Date()) {
      throw new AppError('Este cupom já expirou.', 400);
    }

    res.json({
      id: coupon.id,
      code: coupon.code,
      discountPercent: Number(coupon.discountPercent),
      expiresAt: coupon.expiresAt,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const data = createOrderSchema.parse(req.body);
    const userId = req.user!.userId;

    const order = await prisma.$transaction(async (tx) => {
      const address = await tx.address.findFirst({
        where: { id: data.addressId, userId },
      });
      if (!address) {
        throw new AppError('Endereço de entrega não encontrado para esta conta.', 404);
      }

      const aggregated = new Map<string, number>();
      for (const item of data.items) {
        aggregated.set(
          item.productVariantId,
          (aggregated.get(item.productVariantId) || 0) + item.quantity
        );
      }

      let subtotal = new Prisma.Decimal(0);
      const orderItemsData: Array<{
        productVariantId: string;
        quantity: number;
        unitPrice: Prisma.Decimal;
      }> = [];

      for (const [productVariantId, quantity] of aggregated.entries()) {
        const variant = await tx.productVariant.findUnique({
          where: { id: productVariantId },
          include: { product: true },
        });

        if (!variant || !variant.product.active) {
          throw new AppError(`Variação de produto indisponível (${productVariantId}).`, 404);
        }

        const updated = await tx.productVariant.updateMany({
          where: {
            id: productVariantId,
            stockQuantity: { gte: quantity },
          },
          data: {
            stockQuantity: { decrement: quantity },
          },
        });

        if (updated.count === 0) {
          throw new AppError(
            `Estoque insuficiente para "${variant.product.name}" (${variant.label}). Disponível: ${variant.stockQuantity}.`,
            400
          );
        }

        const unitPrice = variant.product.promoPrice ?? variant.product.basePrice;
        subtotal = subtotal.add(unitPrice.mul(quantity));

        orderItemsData.push({
          productVariantId,
          quantity,
          unitPrice,
        });
      }

      let couponId: string | null = null;
      let discountAmount = new Prisma.Decimal(0);

      if (data.couponCode && data.couponCode.trim()) {
        const code = data.couponCode.trim().toUpperCase();
        const coupon = await tx.coupon.findUnique({ where: { code } });
        if (!coupon || !coupon.active) {
          throw new AppError('Cupom inválido ou inativo.', 400);
        }
        if (coupon.expiresAt && coupon.expiresAt < new Date()) {
          throw new AppError('Este cupom já expirou.', 400);
        }
        couponId = coupon.id;
        discountAmount = subtotal
          .mul(coupon.discountPercent)
          .div(100)
          .toDecimalPlaces(2);
      }

      const subtotalAfterDiscount = Prisma.Decimal.max(
        subtotal.sub(discountAmount),
        new Prisma.Decimal(0)
      );

      const freeThreshold = new Prisma.Decimal(env.freeShippingThreshold);
      const shippingCost = subtotalAfterDiscount.gte(freeThreshold)
        ? new Prisma.Decimal(0)
        : new Prisma.Decimal(env.defaultShippingCost).toDecimalPlaces(2);

      const total = subtotalAfterDiscount.add(shippingCost).toDecimalPlaces(2);

      return tx.order.create({
        data: {
          userId,
          addressId: address.id,
          couponId,
          status: OrderStatus.PENDING,
          subtotal: subtotal.toDecimalPlaces(2),
          discountAmount,
          shippingCost,
          total,
          paymentMethod: data.paymentMethod,
          items: {
            create: orderItemsData,
          },
        },
        include: orderInclude,
      });
    });

    let paymentInfo: {
      externalPaymentId?: string;
      status?: string;
      qrCode?: string;
      qrCodeBase64?: string;
      ticketUrl?: string;
      initPoint?: string;
      sandboxInitPoint?: string;
      preferenceId?: string;
    } | null = null;

    if (!env.mpAccessToken) {
      console.warn(
        '[Mercado Pago] MP_ACCESS_TOKEN não configurado — não será gerada preferência de pagamento. Configure MP_ACCESS_TOKEN no Render.'
      );
    } else if (data.paymentMethod === 'PIX') {
      try {
        const mpPayment = await createPixPayment({
          orderId: order.id,
          amount: Number(order.total),
          description: `Edclaudia Ribeiro | Pedido #${order.id.slice(-8).toUpperCase()}`,
          payerEmail: order.user.email,
          payerName: order.user.name,
          payerCpf: order.user.cpf,
        });

        if (mpPayment?.id) {
          await prisma.order.update({
            where: { id: order.id },
            data: { externalPaymentId: String(mpPayment.id) },
          });

          paymentInfo = {
            externalPaymentId: String(mpPayment.id),
            status: mpPayment.status,
            qrCode: mpPayment.point_of_interaction?.transaction_data?.qr_code,
            qrCodeBase64: mpPayment.point_of_interaction?.transaction_data?.qr_code_base64,
            ticketUrl: mpPayment.point_of_interaction?.transaction_data?.ticket_url,
          };
        }
      } catch (mpError) {
        console.error(
          '[Mercado Pago] Falha ao gerar cobrança Pix:',
          mpError instanceof Error ? mpError.stack ?? mpError.message : String(mpError)
        );
      }
    } else if (data.paymentMethod === 'CREDIT_CARD' || data.paymentMethod === 'DEBIT_CARD') {
      try {
        const preference = await createCheckoutPreference({
          orderId: order.id,
          amount: Number(order.total),
          payerEmail: order.user.email,
          payerName: order.user.name,
          items: order.items.map((item) => ({
            id: item.productVariantId,
            title: item.variant.product.name,
            quantity: item.quantity,
            unit_price: Number(item.unitPrice),
          })),
          shippingAmount: Number(order.shippingCost),
          discountAmount: Number(order.discountAmount),
        });

        if (preference?.id) {
          await prisma.order.update({
            where: { id: order.id },
            data: { externalPaymentId: String(preference.id) },
          });

          paymentInfo = {
            externalPaymentId: String(preference.id),
            initPoint: preference.initPoint,
            sandboxInitPoint: preference.sandboxInitPoint,
            preferenceId: String(preference.id),
          };
        }
      } catch (mpError) {
        console.error(
          '[Mercado Pago] Falha ao gerar preferência de checkout:',
          mpError instanceof Error ? mpError.stack ?? mpError.message : String(mpError)
        );
      }
    }

    res.status(201).json({
      order,
      payment: paymentInfo,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/my', requireAuth, async (req, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.user!.userId },
      orderBy: { createdAt: 'desc' },
      include: orderInclude,
    });
    res.json(orders);
  } catch (err) {
    next(err);
  }
});

router.get('/admin/summary', requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const [revenueAgg, totalOrders, pendingOrders, lowStockVariants] = await Promise.all([
      prisma.order.aggregate({
        _sum: { total: true },
        where: { status: { in: [OrderStatus.PAID, OrderStatus.SHIPPED, OrderStatus.DELIVERED] } },
      }),
      prisma.order.count(),
      prisma.order.count({ where: { status: OrderStatus.PENDING } }),
      prisma.productVariant.findMany({
        where: { stockQuantity: { lte: 3 } },
        orderBy: { stockQuantity: 'asc' },
        take: 15,
        include: {
          product: {
            select: { id: true, name: true, slug: true },
          },
        },
      }),
    ]);

    res.json({
      totalRevenue: Number(revenueAgg._sum.total || 0),
      totalOrders,
      pendingOrders,
      lowStockVariants,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const statusParam = req.query.status;
    const where: Prisma.OrderWhereInput = {};

    if (
      typeof statusParam === 'string' &&
      Object.values(OrderStatus).includes(statusParam as OrderStatus)
    ) {
      where.status = statusParam as OrderStatus;
    }

    const orders = await prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: orderInclude,
    });

    res.json(orders);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: String(req.params.id) },
      include: orderInclude,
    });

    if (!order) {
      throw new AppError('Pedido não encontrado.', 404);
    }

    if (order.userId !== req.user!.userId && req.user!.role !== Role.ADMIN) {
      throw new AppError('Sem permissão para visualizar este pedido.', 403);
    }

    res.json(order);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/status', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const data = updateStatusSchema.parse(req.body);

    const existingOrder = await prisma.order.findUnique({
      where: { id: String(req.params.id) },
      include: { items: true },
    });

    if (!existingOrder) {
      throw new AppError('Pedido não encontrado.', 404);
    }

    const order = await prisma.order.update({
      where: { id: String(req.params.id) },
      data: {
        ...(data.status !== undefined ? { status: data.status } : {}),
        ...(data.trackingCode !== undefined ? { trackingCode: data.trackingCode } : {}),
      },
      include: orderInclude,
    });

    // Restaura o estoque quando o pedido passa para CANCELED a partir de PENDING ou PAID
    if (
      data.status === OrderStatus.CANCELED &&
      existingOrder.status !== OrderStatus.CANCELED &&
      existingOrder.status !== OrderStatus.DELIVERED
    ) {
      await prisma.$transaction(async (tx) => {
        for (const item of existingOrder.items) {
          await tx.productVariant.update({
            where: { id: item.productVariantId },
            data: {
              stockQuantity: { increment: item.quantity },
            },
          });
        }
      });
    }

    res.json(order);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: String(req.params.id) },
      include: { items: true },
    });

    if (!order) {
      throw new AppError('Pedido não encontrado.', 404);
    }

    if (order.status !== OrderStatus.CANCELED) {
      throw new AppError('Apenas pedidos cancelados podem ser excluídos.', 400);
    }

    await prisma.$transaction(async (tx) => {
      await tx.orderItem.deleteMany({ where: { orderId: order.id } });
      await tx.order.delete({ where: { id: order.id } });
    });

    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
