import { MercadoPagoConfig, Payment } from 'mercadopago';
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
