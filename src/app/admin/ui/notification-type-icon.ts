import { AdminIconName } from './admin-icon';

const TYPE_ICON: Record<string, AdminIconName> = {
  SellerApplicationSubmitted: 'usercheck',
  ComplaintReceived: 'flag',
  PayoutRequested: 'wallet',
  NewOrder: 'receipt',
  NewInquiry: 'bell',
  NewReview: 'star',
  ApplicationApproved: 'usercheck',
  ApplicationRejected: 'usercheck',
  OrderConfirmed: 'receipt',
  OrderShipped: 'receipt',
  OrderDelivered: 'receipt',
  OrderCancelled: 'receipt',
  InquiryAnswered: 'bell',
};

/** Notification turiga mos admin ikonka (bell + toast bir xil ishlatadi). */
export function notificationTypeIcon(type: string): AdminIconName {
  return TYPE_ICON[type] ?? 'bell';
}
