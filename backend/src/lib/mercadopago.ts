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
  const result = await preference.create({
    body: {
      items: input.items.map((item) => ({
        id: item.id,
        title: item.title,
        quantity: item.quantity,
        unit_price: item.unit_price,
        currency_id: 'BRL',
      })),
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

  return payment.create({
    body: {
      transaction_amount: Number(input.amount.toFixed(2)),
      description: input.description,
      payment_method_id: 'pix',
      external_reference: input.orderId,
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
