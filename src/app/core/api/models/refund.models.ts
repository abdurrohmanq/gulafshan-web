// Qaytarish (refund) kontraktlari (Gulafshan.API → Refunds).

/** Backend RefundReason enum (so'rov tanasida raqam sifatida yuboriladi). */
export const RefundReason = {
  Damaged: 1,
  NotAsDescribed: 2,
  WrongItem: 3,
  Dead: 4,
  Other: 5,
} as const;
export type RefundReason = (typeof RefundReason)[keyof typeof RefundReason];

/** Backend RefundStatus enum (raqamli — GET /refunds?status= filtri uchun). */
export const RefundStatus = {
  Pending: 1,
  Approved: 2,
  Rejected: 3,
  Refunded: 4,
} as const;
export type RefundStatus = (typeof RefundStatus)[keyof typeof RefundStatus];

/** RefundModel `reason`/`status` maydonlari enum NOMI (string) sifatida keladi. */
export type RefundReasonName = 'Damaged' | 'NotAsDescribed' | 'WrongItem' | 'Dead' | 'Other';
export type RefundStatusName = 'Pending' | 'Approved' | 'Rejected' | 'Refunded';

/** `GET /refunds/mine` va `GET /refunds` element (RefundModel). */
export interface Refund {
  id: string;
  orderItemId: string;
  productName: string;
  reason: RefundReasonName;
  description: string;
  requestedAmount: number;
  status: RefundStatusName;
  reviewerNote: string | null;
  mediaUrls: string[];
  createdAtUtc: string;
  reviewedAtUtc: string | null;
}

/** `POST /refunds` (CreateRefundRequestCommand) tanasi. Media alohida yuklanadi. */
export interface CreateRefundRequest {
  orderItemId: string;
  reason: RefundReason;
  description: string;
}
