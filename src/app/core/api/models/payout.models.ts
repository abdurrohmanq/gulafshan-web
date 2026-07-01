// To'lov (payout) kontraktlari (Gulafshan.API → Payouts, admin tomoni).

/** `GET /admin/payouts/pending` element (PendingPayoutModel) — Available daromadi bor sotuvchi. */
export interface PendingPayout {
  sellerId: string;
  sellerName: string;
  storeName: string;
  availableAmount: number;
  earningCount: number;
}
