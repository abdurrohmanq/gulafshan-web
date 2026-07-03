// Sharh kontraktlari (Gulafshan.API → Reviews).

/** Backend ReviewStatus enum. */
export const ReviewStatus = {
  Pending: 1,
  Approved: 5,
  NotApproved: 8,
} as const;
export type ReviewStatus = (typeof ReviewStatus)[keyof typeof ReviewStatus];

/** `POST /reviews/my/list` element (ReviewModel). */
export interface MyReview {
  id: string;
  productId: string;
  productName: string;
  rating: number;
  comment: string | null;
  isVerifiedPurchase: boolean;
  status: ReviewStatus;
  createdAt: string;
}

/** `POST /reviews/admin/list` element (ReviewModel) — admin moderatsiyasi. */
export interface AdminReview {
  id: string;
  productId: string;
  productName: string;
  customerId: string;
  customerName: string;
  rating: number;
  comment: string | null;
  isVerifiedPurchase: boolean;
  status: ReviewStatus;
  createdAt: string;
}

/** `POST /products/{id}/reviews/list` element (ReviewModel). */
export interface ProductReview {
  id: string;
  productId: string;
  customerId: string;
  customerName: string;
  rating: number;
  comment: string | null;
  isVerifiedPurchase: boolean;
  status: ReviewStatus;
  createdAt: string;
}
