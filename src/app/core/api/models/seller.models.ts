// Sotuvchi kontraktlari (Gulafshan.API → Sellers).

/** Backend SellerStatus enum. */
export const SellerStatus = {
  Draft: 0,
  Pending: 1,
  Active: 2,
  Rejected: 3,
  Suspended: 4,
} as const;
export type SellerStatus = (typeof SellerStatus)[keyof typeof SellerStatus];

/** `POST /sellers` (CreateSellerCommand) — yaratilgan sotuvchi Id'sini qaytaradi. */
export interface CreateSellerRequest {
  firstName: string;
  lastName: string;
  middleName?: string | null;
  phone: string;
  storeId: string;
}

/** `POST /sellers/list` element (SellerModel) — admin: sotuvchi arizalari/sotuvchilar. */
export interface SellerApplication {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  middleName: string | null;
  phone: string;
  status: SellerStatus;
  rejectionReason: string | null;
  storeId: string;
  storeName: string;
  createdAt: string;
}

/** `GET /sellers/me` (MySellerStatusModel) — joriy foydalanuvchi arizasi holati. */
export interface MySellerStatus {
  sellerId: string;
  storeId: string;
  status: SellerStatus;
  rejectionReason: string | null;
  storeName: string;
  storeSlug: string;
  /** Sotuvchining to'liq ismi (header'da ko'rsatiladi). */
  fullName: string;
}
