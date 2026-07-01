// Buyurtma kontraktlari (Gulafshan.API → Orders).

/** Backend OrderStatus enum. */
export const OrderStatus = {
  Pending: 1,
  Confirmed: 2,
  Shipped: 3,
  Delivered: 4,
  Cancelled: 5,
} as const;
export type OrderStatus = (typeof OrderStatus)[keyof typeof OrderStatus];

/** Backend PaymentStatus enum. */
export const PaymentStatus = {
  Pending: 1,
  Paid: 2,
  Failed: 3,
  Refunded: 4,
} as const;
export type PaymentStatus = (typeof PaymentStatus)[keyof typeof PaymentStatus];

/** Backend PaymentMethod enum. */
export const PaymentMethod = {
  Click: 1,
  Payme: 2,
  Uzum: 3,
  Cash: 4,
} as const;
export type PaymentMethod = (typeof PaymentMethod)[keyof typeof PaymentMethod];

/** `POST /orders` (PlaceOrderCommand) — checkout. */
export interface PlaceOrderRequest {
  shippingAddressId: string;
  paymentMethod: PaymentMethod;
  customerNote?: string | null;
}

/** Backend OrderItemStatus enum (seller tomoni element holati). */
export const OrderItemStatus = {
  Pending: 1,
  Processing: 2,
  Shipped: 3,
  Delivered: 4,
  Cancelled: 5,
} as const;
export type OrderItemStatus = (typeof OrderItemStatus)[keyof typeof OrderItemStatus];

/** `POST /orders/store-items/list` element (StoreOrderItemModel) — seller paneli. */
export interface StoreOrderItem {
  id: string;
  orderId: string;
  orderNumber: string;
  productName: string;
  variantInfo: string | null;
  unitPrice: number;
  quantity: number;
  totalPrice: number;
  status: OrderItemStatus;
  trackingNumber: string | null;
  placedAtUtc: string;
  cityName: string;
  district: string;
}

/** `POST /orders/admin/list` element (AdminOrderModel) — admin paneli. */
export interface AdminOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: string | null;
  total: number;
  itemCount: number;
  placedAtUtc: string;
}

/** `POST /orders/list` element (OrderSummaryModel). */
export interface OrderSummary {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  /** Yetkazib berish jarayoni — elementlar (OrderItem) holatidan agregat. */
  itemStatus: OrderItemStatus;
  paymentStatus: PaymentStatus;
  total: number;
  itemCount: number;
  placedAtUtc: string;
  thumbnailUrl: string | null;
}
