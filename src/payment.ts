import { randomUUID } from 'node:crypto';

export interface PaymentRequest {
  token: string;
  amountCents: number;
}

export type PaymentResult = { approved: true; reference: string } | { approved: false };
export type Pay = (request: PaymentRequest) => Promise<PaymentResult>;

export const demoPayment: Pay = async ({ token }) => {
  if (!token.trim() || token === 'declined') return { approved: false };
  return { approved: true, reference: randomUUID() };
};
