import { OrderStatus } from '@prisma/client';
import { MercadoPagoConfig, Payment, Preference } from 'mercadopago';
import { env } from '../config/env';

let mpClient: MercadoPagoConfig | null = null;

export function getMercadoPagoClient(): MercadoPagoConfig | null {
  if (!env.mpAccessToken) return null;
  if (!mpClient) {
    mpClient = new MercadoPagoConfig({
      accessToken: env.mpAccessToken,
    });
  }
  return mpClient;
}

export async function fetchMercadoPagoPayment(paymentId: string) {
  const client = getMercadoPagoClient();
  if (!client) {
    return null;
  }
  const payment = new Payment(client);
  return payment.get({ id: paymentId });
}

export interface MercadoPagoPayment {
  id?: string | number;
  status?: string;
  transaction_amount?: number;
  currency_id?: string;
  external_reference?: string;
  payment_method_id?: string;
  point_of_interaction?: {
    transaction_data?: {
      qr_code?: string;
      qr_code_base64?: string;
      ticket_url?: string;
    };
  };
}

export interface CreateCheckoutPreferenceInput {
  orderId: string;
  amount: number;
  payerEmail: string;
  payerName: string;
  items: Array<{
    id: string;
    title: string;
    quantity: number;
    unit_price: number;
  }>;
  shippingAmount?: number;
  discountAmount?: number;
  notificationUrl?: string;
}

export interface CheckoutPreferenceResult {
  id: string;
  initPoint?: string;
  sandboxInitPoint?: string;
  status?: string;
}

export async function createCheckoutPreference(
  input: CreateCheckoutPreferenceInput
): Promise<CheckoutPreferenceResult | null> {
  const client = getMercadoPagoClient();
  if (!client) {
    return null;
  }

  const payerName = input.payerName.trim();
  const nameParts = payerName.split(/\s+/);
  const firstName = nameParts[0] || '';
  const lastName = nameParts.slice(1).join(' ') || firstName;

  const preference = new Preference(client);

  // Calcula subtotal dos produtos para distribuir o desconto proporcionalmente
  const itemSubtotals = input.items.map(
    (item) => Number(item.unit_price) * item.quantity
  );
  const itemsSubtotal = itemSubtotals.reduce((a, b) => a + b, 0);

  const preferenceItems = input.items.map((item, index) => {
    const itemSubtotal = itemSubtotals[index];
    let unitPrice = Number(item.unit_price);

    if ((input.discountAmount || 0) > 0 && itemsSubtotal > 0) {
      // Aplica desconto proporcional ao preço unitário do item
      const proportionalDiscount =
        (Number(input.discountAmount) * itemSubtotal) / itemsSubtotal;
      unitPrice = Math.max(0, Number(item.unit_price) - proportionalDiscount / item.quantity);
    }

    return {
      id: item.id,
      title: item.title,
      quantity: item.quantity,
      unit_price: Number(unitPrice.toFixed(2)),
      currency_id: 'BRL',
    };
  });

  const result = await preference.create({
    body: {
      items: preferenceItems,
      ...(((input.shippingAmount || 0) > 0) && {
        shipments: {
          cost: Number(input.shippingAmount!.toFixed(2)),
        },
      }),
      payer: {
        name: firstName,
        surname: lastName,
        email: input.payerEmail,
      },
      external_reference: input.orderId,
      payment_methods: {
        excluded_payment_methods: [],
        excluded_payment_types: [],
        installments: 12,
      },
      back_urls: {
        success: `${env.frontendUrl}/minha-conta`,
        failure: `${env.frontendUrl}/minha-conta`,
        pending: `${env.frontendUrl}/minha-conta`,
      },
      ...((input.notificationUrl || env.backendUrl ? { notification_url: `${input.notificationUrl || env.backendUrl}/api/webhooks/mercadopago` } : {})),
      auto_return: 'approved',
    },
  });

  return {
    id: String(result.id),
    initPoint: result.init_point ?? undefined,
    sandboxInitPoint: result.sandbox_init_point ?? undefined,
  };
}

export interface CreatePixPaymentInput {
  orderId: string;
  amount: number;
  description: string;
  payerEmail: string;
  payerName: string;
  payerCpf?: string | null;
}

export async function createPixPayment(input: CreatePixPaymentInput) {
  const client = getMercadoPagoClient();
  if (!client) {
    return null;
  }

  const payment = new Payment(client);
  const [firstName, ...rest] = input.payerName.trim().split(/\s+/);
  const lastName = rest.join(' ') || firstName;

  const notificationUrl = env.backendUrl
    ? `${env.backendUrl}/api/webhooks/mercadopago`
    : undefined;

  return payment.create({
    body: {
      transaction_amount: Number(input.amount.toFixed(2)),
      description: input.description,
      payment_method_id: 'pix',
      external_reference: input.orderId,
      ...(notificationUrl ? { notification_url: notificationUrl } : {}),
      payer: {
        email: input.payerEmail,
        first_name: firstName,
        last_name: lastName,
        ...(input.payerCpf
          ? {
              identification: {
                type: 'CPF',
                number: input.payerCpf.replace(/\D/g, ''),
              },
            }
          : {}),
      },
    },
  });
}

export function mapMercadoPagoStatus(mpStatus: string): OrderStatus | null {
  switch (mpStatus) {
    case 'approved':
      return OrderStatus.PAID;
    case 'rejected':
    case 'cancelled':
      return OrderStatus.CANCELED;
    case 'pending':
    case 'in_process':
    case 'in_mediation':
      return OrderStatus.PENDING;
    default:
      return null;
  }
}
