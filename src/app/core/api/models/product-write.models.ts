// Mahsulot yaratish/tahrirlash kontraktlari (Gulafshan.API → CreateProduct/AddVariant).

// ─── CareGuide enumlari (backend qiymatlari) ───
export const WateringLevel = { Daily: 1, TwiceAWeek: 2, Weekly: 3, Biweekly: 4, Monthly: 5 } as const;
export const LightLevel = { FullSun: 1, PartialShade: 2, IndirectLight: 3, LowLight: 4 } as const;
export const HumidityLevel = { Low: 1, Medium: 2, High: 3 } as const;
export const DifficultyLevel = { Beginner: 1, Intermediate: 2, Expert: 3 } as const;
export const ToxicityLevel = { Safe: 1, MildlyToxic: 2, Toxic: 3 } as const;

/** Default variant narx/stok ma'lumoti (ProductPricingData). */
export interface ProductPricingData {
  price: number;
  compareAtPrice: number | null;
  stockQuantity: number;
  sku: string | null;
  potSize: string | null;
  heightCm: number | null;
  ageMonths: number | null;
}

/** Parvarish qo'llanmasi (CareGuideData) — enum raqamlar. */
export interface CareGuideData {
  watering: number;
  lightNeed: number;
  humidity: number;
  difficulty: number;
  toxicity: number;
  temperatureRange: string | null;
  soilType: string | null;
  additionalNotes: string | null;
}

/** Bitta kategoriya-atribut qiymati (ProductAttributeData). */
export interface ProductAttributeData {
  attributeId: string;
  value: string;
}

/** `POST /products` (CreateProductCommand). */
export interface CreateProductRequest {
  categoryId: string;
  name: string;
  slug: string;
  description: string;
  shortDescription: string;
  pricing: ProductPricingData;
  careGuide: CareGuideData | null;
  attributes: ProductAttributeData[];
}

/**
 * `PUT /products/{id}` (UpdateProductCommand). careGuide=null → o'zgartirilmaydi;
 * attributes=null → o'zgartirilmaydi (mavjudi saqlanadi).
 */
export interface UpdateProductRequest {
  categoryId: string;
  name: string;
  slug: string;
  description: string;
  shortDescription: string;
  pricing: ProductPricingData;
  careGuide: CareGuideData | null;
  attributes: ProductAttributeData[] | null;
}

/** `POST /products/{id}/variants` (AddVariantCommand). */
export interface AddVariantRequest {
  sku: string | null;
  price: number;
  compareAtPrice: number | null;
  stockQuantity: number;
  potSize: string | null;
  heightCm: number | null;
  ageMonths: number | null;
}

/** `PUT /products/variants/{variantId}` (UpdateVariantCommand). */
export interface UpdateVariantRequest {
  price: number;
  compareAtPrice: number | null;
  stockQuantity: number;
  potSize: string | null;
  heightCm: number | null;
  ageMonths: number | null;
}
