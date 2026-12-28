import { NextFunction, Request, Response, Router } from 'express';
import crypto from 'crypto';
import { OrderStatus } from '@prisma/client';
import { fetchMercadoPagoPayment } from '../lib/mercadopago';
import { prisma } from '../lib/prisma';
import { env } from '../config/env';

const router = Router();

function captureRawBody(req: Request, res: Response, next: NextFunction): void {
  const chunks: Buffer[] = [];
  req.on('data', (chunk: Buffer) => chunks.push(chunk));
  req.on('end', () => {
    (req as Request & { rawBody?: string }).rawBody = Buffer.concat(chunks).toString('utf8');
    next();
  });
  req.on('error', next);
}

function verifyMercadoPagoSignature(req: Request): { valid: boolean; reason?: string } {
  const secret = env.mpWebhookSecret;
  if (!secret) {
    console.warn('[Mercado Pago Webhook] MP_WEBHOOK_SECRET não definido — pulando validação de assinatura (ambiente local).');
    return { valid: true };
  }

  const signature = req.headers['x-signature'] as string | undefined;
  if (!signature) {
    return { valid: false, reason: 'Header x-signature ausente.' };
  }

  let timestamp = '';
  let v1 = '';
  for (const part of signature.split(',')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    const key = part.slice(0, eq);
    const value = part.slice(eq + 1);
    if (key === 't') timestamp = value;
    if (key === 'v1') v1 = value;
  }

  if (!timestamp || !v1) {
    return { valid: false, reason: 'Formato de assinatura inválido.' };
  }

  const rawBody = (req as Request & { rawBody?: string }).rawBody || '';
  const payload = `${timestamp}.${rawBody}`;
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');

  const expectedBuf = Buffer.from(expected, 'hex');
  const v1Buf = Buffer.from(v1, 'hex');
  if (expectedBuf.length !== v1Buf.length || !crypto.timingSafeEqual(expectedBuf, v1Buf)) {
    return { valid: false, reason: 'Assinatura HMAC-SHA256 inválida.' };
  }

  return { valid: true };
}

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

router.post('/mercadopago', captureRawBody, async (req, res, next) => {
  try {
    const body = req.body || {};
    const query = req.query || {};

    const signatureCheck = verifyMercadoPagoSignature(req);
    if (!signatureCheck.valid) {
      console.warn(`[Mercado Pago Webhook] Assinatura inválida: ${signatureCheck.reason}`);
      res.status(401).json({ error: 'Assinatura inválida.' });
      return;
    }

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
