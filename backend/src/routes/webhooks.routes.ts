import { NextFunction, Request, Response, Router } from 'express';
import crypto from 'crypto';
import { OrderStatus } from '@prisma/client';
import { fetchMercadoPagoPayment, mapMercadoPagoStatus } from '../lib/mercadopago';
import { prisma } from '../lib/prisma';
import { env } from '../config/env';

const router = Router();

// O raw body é capturado pelo verify do express.json() em server.ts durante o parsing.
// Este middleware apenas garante que rawBody esteja disponível e chama next().
function captureRawBody(_req: Request, _res: Response, next: NextFunction): void {
  next();
}

function verifyMercadoPagoSignature(req: Request): { valid: boolean; reason?: string } {
  const secret = env.mpWebhookSecret;
  if (!secret) {
    // Falha fechada: sem segredo configurado, nenhum webhook é considerado autêntico.
    return { valid: false, reason: 'MP_WEBHOOK_SECRET não configurado.' };
  }

  const signature = req.headers['x-signature'] as string | undefined;
  if (!signature) {
    return { valid: false, reason: 'Header x-signature ausente.' };
  }

  // O Mercado Pago envia x-signature no formato: ts=<timestamp>,v1=<hash_hex>
  let ts = '';
  let v1 = '';
  for (const part of signature.split(',')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    const key = part.slice(0, eq).trim();
    const value = part.slice(eq + 1).trim();
    if (key === 'ts') ts = value;
    if (key === 'v1') v1 = value;
  }

  if (!ts || !v1) {
    return { valid: false, reason: 'Formato de assinatura inválido.' };
  }

  // Valida frescor do timestamp (replay attack): janela de 5 minutos.
  // O Mercado Pago envia `ts` em segundos; aceita também milissegundos para robustez.
  const tsNum = Number(ts);
  if (!Number.isFinite(tsNum)) {
    return { valid: false, reason: 'Timestamp do webhook inválido.' };
  }
  const tsSeconds = tsNum > 1e12 ? tsNum / 1000 : tsNum;
  const nowSeconds = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSeconds - tsSeconds) > 300) {
    return { valid: false, reason: 'Timestamp do webhook fora da janela de 5 minutos.' };
  }

  // Manifest oficial do Mercado Pago: id:<data.id>;request-id:<x-request-id>;ts:<ts>;
  const dataId = String((req.body as { data?: { id?: string } })?.data?.id ?? '').trim();
  const requestId = String(req.headers['x-request-id'] ?? '').trim();
  const payload = `id:${dataId};request-id:${requestId};ts:${ts};`;
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');

  const expectedBuf = Buffer.from(expected, 'hex');
  const v1Buf = Buffer.from(v1, 'hex');
  if (expectedBuf.length !== v1Buf.length || !crypto.timingSafeEqual(expectedBuf, v1Buf)) {
    return { valid: false, reason: 'Assinatura HMAC-SHA256 inválida.' };
  }

  return { valid: true };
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
  const mpStatusRaw = mpPayment?.status || (body.status ? String(body.status) : '');
  const mpAmount = mpPayment?.transaction_amount ?? null;
  const mpCurrency = mpPayment?.currency_id ?? null;
  const nextStatus = mapMercadoPagoStatus(mpStatusRaw);

  console.log(
    `[Mercado Pago Webhook] external_reference=${externalReference ?? '(não informado)'} | ` +
    `mpStatus=${mpStatusRaw ?? '(não informado)'} | nextStatus=${nextStatus ?? '(não mapeado)'}`
  );

  if (!nextStatus) {
    console.log(
      `[Mercado Pago Webhook] Status não mapeado para OrderStatus: mpStatus=${mpStatusRaw}. Ignorando atualização.`
    );
    res.status(200).json({ received: true, paymentId, status: mpStatusRaw ?? 'unknown' });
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

  // Confere que o valor pago cobre o total do pedido antes de quitar.
  if (nextStatus === OrderStatus.PAID && mpAmount !== null) {
    const orderTotal = Number(order.total);
    if (mpAmount < orderTotal || mpCurrency !== 'BRL') {
      console.log(
        `[Mercado Pago Webhook] Valor do pagamento não confere: pago=${mpAmount} ${mpCurrency} total=${orderTotal}. Mantendo PENDING.`
      );
      res.status(200).json({
        received: true,
        orderId: order.id,
        status: order.status,
        message: 'Valor do pagamento não confere com o total do pedido.',
      });
      return;
    }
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
