// So'rov (inquiry) kontraktlari (Gulafshan.API → Inquiries).

/** `POST /inquiries/store/list` element (InquirySummaryModel). */
export interface InquirySummary {
  id: string;
  productId: string;
  productName: string;
  productThumbnail: string | null;
  customerId: string;
  customerName: string;
  isAnswered: boolean;
  lastMessageAtUtc: string;
  lastMessagePreview: string | null;
  unreadCount: number;
}
