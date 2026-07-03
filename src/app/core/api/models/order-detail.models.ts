// Buyurtma tafsiloti kontraktlari (Gulafshan.API → GetOrderById).
import { OrderItemStatus, OrderStatus, PaymentStatus } from './order.models';

/** `GET /orders/{id}` element (OrderItemModel). */
export interface OrderItem {
  id: string;
  variantId: string;
  productId: string;
  productName: string;
  variantInfo: string | null;
  thumbnailUrl: string | null;
  storeId: string;
  storeName: string;
  unitPrice: number;
  quantity: number;
  totalPrice: number;
  status: OrderItemStatus;
  trackingNumber: string | null;
  /** Mijoz bu element uchun sharh yozganmi (sharh tugmasini yashirish uchun). */
  hasReview: boolean;
}

/** `GET /orders/{id}` (OrderDetailsModel). */
export interface OrderDetails {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: string | null;
  subtotal: number;
  discountAmount: number;
  deliveryFee: number;
  total: number;
  customerNote: string | null;
  placedAtUtc: string;
  completedAtUtc: string | null;
  cancelledAtUtc: string | null;
  cityName: string;
  district: string;
  street: string;
  houseNumber: string;
  items: OrderItem[];
}
