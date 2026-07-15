import { PagedList } from './paging.models';
import { ProductSummary } from './product.models';

/** Backend ProductSortOption (enum raqam sifatida seriallanadi). */
export const ProductSort = {
  Relevance: 0,
  PriceAsc: 1,
  PriceDesc: 2,
  RatingDesc: 3,
  Newest: 4,
  Popular: 5,
} as const;
export type ProductSort = (typeof ProductSort)[keyof typeof ProductSort];

/** `POST /products/search` so'rovi (SearchProductsQuery). */
export interface ProductSearchCriteria {
  text?: string | null;
  categoryId?: string | null;
  storeId?: string | null;
  minPrice?: number | null;
  maxPrice?: number | null;
  inStockOnly?: boolean;
  petSafeOnly?: boolean;
  difficulty?: string | null;
  lightNeed?: string | null;
  watering?: string | null;
  minRating?: number | null;
  featuredOnly?: boolean;
  /** Faqat kamida bir marta sotilgan mahsulotlar (best-seller bo'limi). */
  soldOnly?: boolean;
  /** Dinamik atribut filtrlari: slug → tanlangan qiymatlar. */
  attributes?: Record<string, string[]>;
  /** Faqat shu mahsulot Id'lari (sevimlilar sahifasi). */
  ids?: string[];
  sort?: ProductSort;
  page?: number;
  pageSize?: number;
}

export interface FacetBucket {
  key: string;
  count: number;
}

export interface PriceRangeFacet {
  min: number;
  max: number;
}

/** Qidiruv facetlari — filtr paneli uchun. */
export interface ProductFacets {
  categories: FacetBucket[];
  difficulty: FacetBucket[];
  lightNeed: FacetBucket[];
  watering: FacetBucket[];
  priceRange: PriceRangeFacet | null;
  petSafeCount: number;
  inStockCount: number;
  /** Dinamik kategoriya-atribut facetlari: slug → (qiymat, soni). */
  attributes: Record<string, FacetBucket[]>;
}

export interface ProductSearchResult {
  items: PagedList<ProductSummary>;
  facets: ProductFacets;
}
