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
  const startTime = Date.now();
  const rawBody = (req as Request & { rawBody?: string }).rawBody || '';
  const body = req.body || {};
  const query = req.query || {};

  console.log(
    `[Mercado Pago Webhook] Webhook recebido. method=${req.method} path=${req.path} ` +
    `bodyKeys=${Object.keys(body).join(',')} queryKeys=${Object.keys(query).join(',')} ` +
    `rawBodyLength=${rawBody.length}`
  );

  const signatureCheck = verifyMercadoPagoSignature(req);
  if (!signatureCheck.valid) {
    console.warn(
      `[Mercado Pago Webhook] Assinatura inválida: ${signatureCheck.reason} | ` +
      `headers x-signature=${req.headers['x-signature'] ? 'presente' : 'ausente'} | ` +
      `headers x-request-id=${req.headers['x-request-id'] ?? 'ausente'}`
    );
    res.status(401).json({ error: 'Assinatura inválida.' });
    return;
  }
  console.log(
    `[Mercado Pago Webhook] Assinatura HMAC-SHA256 válida. | ` +
    `headers x-request-id=${req.headers['x-request-id'] ?? 'ausente'}`
  );

  const topic = String(body.type || body.topic || query.type || query.topic || '');
  const paymentId = String(
    body?.data?.id || query['data.id'] || query.id || body.id || ''
  ).trim();

  console.log(
    `[Mercado Pago Webhook] topic=${topic || '(não informado)'} | ` +
    `type=${body.type ?? '(não informado)'} | ` +
    `paymentId=${paymentId || '(não informado)'} | ` +
    `action=${body.action ?? '(não informado)'}`
  );

  if (!paymentId || (topic && !topic.includes('payment'))) {
    console.log(
      `[Mercado Pago Webhook] Ignorado: paymentId ausente ou topic não é payment. ` +
      `paymentId=${paymentId} topic=${topic}`
    );
    res.status(200).json({ received: true, ignored: true });
    return;
  }

  let mpPayment = null;
  try {
    console.log(`[Mercado Pago Webhook] Consultando pagamento na API oficial: paymentId=${paymentId}`);
    mpPayment = await fetchMercadoPagoPayment(paymentId);
    console.log(
      `[Mercado Pago Webhook] Resposta da API: status=${mpPayment?.status ?? '(não retornado)'} | ` +
      `external_reference=${mpPayment?.external_reference ?? '(não retornado)'} | ` +
      `payment_method_id=${mpPayment?.payment_method_id ?? '(não retornado)'}`
    );
  } catch (err) {
    console.error(
      `[Mercado Pago Webhook] Erro ao consultar pagamento na API: paymentId=${paymentId} | ` +
      `erro=${err instanceof Error ? err.stack ?? err.message : String(err)}`
    );
  }

  const externalReference =
    mpPayment?.external_reference || (body.external_reference ? String(body.external_reference) : undefined);
  const mpStatus = mpPayment?.status || (body.status ? String(body.status) : undefined);
  const nextStatus = mapMercadoPagoStatus(mpStatus);

  console.log(
    `[Mercado Pago Webhook] external_reference=${externalReference ?? '(não informado)'} | ` +
    `mpStatus=${mpStatus ?? '(não informado)'} | nextStatus=${nextStatus ?? '(não mapeado)'}`
  );

  if (!nextStatus) {
    console.log(
      `[Mercado Pago Webhook] Status não mapeado para OrderStatus: mpStatus=${mpStatus}. Ignorando atualização.`
    );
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
    console.warn(
      `[Mercado Pago Webhook] Pedido não encontrado. external_reference=${externalReference} | ` +
      `paymentId=${paymentId} | externalPaymentId search fallback`
    );
    res.status(200).json({ received: true, orderFound: false, paymentId });
    return;
  }

  console.log(
    `[Mercado Pago Webhook] Pedido encontrado: orderId=${order.id} | ` +
    `statusAtual=${order.status} | nextStatus=${nextStatus} | externalPaymentId=${order.externalPaymentId ?? '(nenhum)'}`
  );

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
        console.log(
          `[Mercado Pago Webhook] Restaurando estoque para pedido cancelado: orderId=${order.id}`
        );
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
    console.log(
      `[Mercado Pago Webhook] Pedido atualizado com sucesso: orderId=${order.id} | ` +
      `status=${order.status} → ${nextStatus} | tempo=${Date.now() - startTime}ms`
    );
  } else {
    console.log(
      `[Mercado Pago Webhook] Pedido já está no status ${nextStatus}. Nenhuma atualização necessária. orderId=${order.id}`
    );
  }

  res.status(200).json({
    received: true,
    orderId: order.id,
    status: nextStatus,
  });
});

export default router;
