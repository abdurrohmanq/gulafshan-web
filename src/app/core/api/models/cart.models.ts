// Savat kontraktlari (Gulafshan.API → Cart).

/** `GET /cart` element (CartItemModel) — bitta savat qatori. */
export interface CartItem {
  productVariantId: string;
  productId: string;
  productName: string;
  productSlug: string;
  sku: string | null;
  potSize: string | null;
  thumbnailUrl: string | null;

  storeId: string;
  storeName: string;

  unitPrice: number;
  compareAtPrice: number | null;
  quantity: number;
  lineTotal: number;

  /** Hozir mavjud stok (StockQuantity − ReservedQuantity). */
  availableQuantity: number;
  /** Variant sotuvda va so'ralgan miqdor mavjud bo'lsa — checkout uchun yaroqli. */
  isAvailable: boolean;
}

/** `GET /cart` (CartModel) — savat aggregati. */
export interface Cart {
  items: CartItem[];
  /** Savatdagi turli qatorlar soni. */
  lineCount: number;
  /** Barcha qatorlardagi mahsulotlarning umumiy soni. */
  totalQuantity: number;
  subtotal: number;
  /** Stokda yo'q yoki nofaol qator bormi — checkout'dan oldin ogohlantirish uchun. */
  hasUnavailableItems: boolean;
}
