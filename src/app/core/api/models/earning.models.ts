// Sotuvchi daromadi (earning ledger) kontraktlari (Gulafshan.API → Earnings).

/** SellerEarningModel `status` maydoni enum NOMI (string) sifatida keladi. */
export type EarningStatusName = 'Pending' | 'Held' | 'Available' | 'PaidOut' | 'Reversed';

/** `GET /seller/earnings` element (SellerEarningModel). */
export interface SellerEarning {
  id: string;
  orderItemId: string;
  productName: string;
  grossAmount: number;
  commissionAmount: number;
  netAmount: number;
  status: EarningStatusName;
  availableAtUtc: string | null;
  createdAtUtc: string;
}

/** `GET /seller/balance` (SellerBalanceModel) — net summalar. */
export interface SellerBalance {
  /** Hold oynasida (yetkazildi, hali payout emas). */
  held: number;
  /** Payout ga tayyor. */
  available: number;
  /** Sotuvchiga to'langan jami. */
  paidOut: number;
}
