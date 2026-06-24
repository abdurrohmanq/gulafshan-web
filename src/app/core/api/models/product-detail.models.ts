// Mahsulot detali (Gulafshan.API → GetProductById / ProductDetailsModel).

/** Backend MediaType enum. */
export const MediaType = { Image: 1, Video: 2 } as const;
export type MediaType = (typeof MediaType)[keyof typeof MediaType];

export interface ProductMedia {
  id: string;
  /** null = umumiy (barcha variantlarda), qiymat = faqat shu variantga xos */
  variantId: string | null;
  type: MediaType;
  originalUrl: string;
  mediumUrl: string | null;
  thumbnailUrl: string | null;
  altText: string | null;
  width: number | null;
  height: number | null;
  durationSeconds: number | null;
  sortOrder: number;
  isPrimary: boolean;
}

export interface ProductVariant {
  id: string;
  sku: string;
  price: number;
  compareAtPrice: number | null;
  stockQuantity: number;
  reservedQuantity: number;
  availableQuantity: number;
  potSize: string | null;
  heightCm: number | null;
  ageMonths: number | null;
  isDefault: boolean;
  isActive: boolean;
}

/** Parvarish qo'llanmasi (enum raqamlar). */
export interface ProductCareGuide {
  watering: number;
  lightNeed: number;
  humidity: number;
  difficulty: number;
  toxicity: number;
  temperatureRange: string | null;
  soilType: string | null;
  additionalNotes: string | null;
}

export interface ProductDetails {
  id: string;
  storeId: string;
  storeName: string;
  storeSlug: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  name: string;
  slug: string;
  description: string;
  shortDescription: string;
  averageRating: number;
  reviewCount: number;
  viewCount: number;
  isFeatured: boolean;
  careGuide: ProductCareGuide | null;
  media: ProductMedia[];
  variants: ProductVariant[];
  createdAt: string;
}
