// To'lov kontraktlari (Gulafshan.API → Payments).
import { PaymentMethod, PaymentStatus } from './order.models';

/** Backend PaymentType enum. */
export const PaymentType = {
  Payment: 1,
  Refund: 2,
} as const;
export type PaymentType = (typeof PaymentType)[keyof typeof PaymentType];

/** `POST /payments/admin/list` element (AdminPaymentModel) — admin paneli. */
export interface AdminPayment {
  id: string;
  orderId: string;
  orderNumber: string;
  customerName: string;
  type: PaymentType;
  method: PaymentMethod;
  amount: number;
  status: PaymentStatus;
  externalTransactionId: string | null;
  createdAtUtc: string;
  completedAtUtc: string | null;
}
