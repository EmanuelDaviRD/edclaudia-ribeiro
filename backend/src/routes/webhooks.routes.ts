import { Router } from 'express';
import { OrderStatus } from '@prisma/client';
import { fetchMercadoPagoPayment } from '../lib/mercadopago';
import { prisma } from '../lib/prisma';

const router = Router();

function mapMercadoPagoStatus(mpStatus?: string): OrderStatus | null {
  switch (mpStatus) {
    case 'approved':
      return OrderStatus.PAID;
    case 'cancelled':
    case 'rejected':
    case 'refunded':
    case 'charged_back':
      return OrderStatus.CANCELED;
    case 'pending':
    case 'in_process':
    case 'authorized':
      return OrderStatus.PENDING;
    default:
      return null;
  }
}

router.post('/mercadopago', async (req, res, next) => {
  try {
    const body = req.body || {};
    const query = req.query || {};

    const topic = String(body.type || body.topic || query.type || query.topic || '');
    const paymentId = String(
      body?.data?.id || query['data.id'] || query.id || body.id || ''
    ).trim();

    if (!paymentId || (topic && !topic.includes('payment'))) {
      res.status(200).json({ received: true, ignored: true });
      return;
    }

    let mpPayment = null;
    try {
      mpPayment = await fetchMercadoPagoPayment(paymentId);
    } catch (err) {
      console.warn('[Mercado Pago Webhook] Não foi possível consultar pagamento na API:', err);
    }

    const externalReference =
      mpPayment?.external_reference || (body.external_reference ? String(body.external_reference) : undefined);
    const mpStatus = mpPayment?.status || (body.status ? String(body.status) : undefined);
    const nextStatus = mapMercadoPagoStatus(mpStatus);

    if (!nextStatus) {
      res.status(200).json({ received: true, paymentId, status: mpStatus ?? 'unknown' });
      return;
    }

    const order = await prisma.order.findFirst({
      where: externalReference
        ? {
            OR: [{ id: externalReference }, { externalPaymentId: paymentId }],
          }
        : { externalPaymentId: paymentId },
      include: { items: true },
    });

    if (!order) {
      res.status(200).json({ received: true, orderFound: false, paymentId });
      return;
    }

    if (order.status !== nextStatus) {
      await prisma.$transaction(async (tx) => {
        await tx.order.update({
          where: { id: order.id },
          data: {
            status: nextStatus,
            externalPaymentId: paymentId,
          },
        });

        // Devolve o estoque caso o pagamento seja cancelado/recusado a partir de um pedido pendente
        if (nextStatus === OrderStatus.CANCELED && order.status === OrderStatus.PENDING) {
          for (const item of order.items) {
            await tx.productVariant.update({
              where: { id: item.productVariantId },
              data: {
                stockQuantity: { increment: item.quantity },
              },
            });
          }
        }
      });
    }

    res.status(200).json({
      received: true,
      orderId: order.id,
      status: nextStatus,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
