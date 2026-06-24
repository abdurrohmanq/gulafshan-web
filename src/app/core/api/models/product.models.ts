// Marketplace API mahsulot kontraktlari (Gulafshan.API → Products).

/** `POST /products/list` element (ProductModel) — seller boshqaruv ro'yxati. */
export interface ProductListItem {
  id: string;
  storeId: string;
  storeName: string;
  categoryId: string;
  categoryName: string;
  name: string;
  slug: string;
  shortDescription: string;
  price: number | null;
  compareAtPrice: number | null;
  isInStock: boolean;
  thumbnailUrl: string | null;
  averageRating: number;
  reviewCount: number;
  isFeatured: boolean;
}

/** `POST /products/search` natija elementi (ProductSearchModel). */
export interface ProductSummary {
  id: string;
  slug: string;
  name: string;
  thumbnailUrl: string | null;
  storeId: string;
  storeName: string;
  storeSlug: string;
  categoryId: string;
  categoryName: string;
  /** Default variant Id — kartochkadan to'g'ridan-to'g'ri savatga qo'shish uchun. */
  defaultVariantId: string | null;
  /** Default variant narxi (ko'rsatish uchun). */
  price: number;
  compareAtPrice: number | null;
  hasDiscount: boolean;
  discountPercent: number;
  /** Barcha aktiv variantlar bo'yicha eng arzon narx (saralash/filtr). */
  minPrice: number;
  averageRating: number;
  reviewCount: number;
  inStock: boolean;
  isFeatured: boolean;
  petSafe: boolean;
  /** "Beginner" | "Intermediate" | "Expert" yoki null. */
  difficulty: string | null;
}
