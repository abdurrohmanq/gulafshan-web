// Marketplace API kategoriya kontraktlari.

/** `GET /categories/tree` — ierarxik daraxt. */
export interface CategoryTreeNode {
  id: string;
  parentId: string | null;
  name: string;
  nameRu: string;
  nameEn: string | null;
  nameKa: string | null;
  slug: string;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
  requiresCareGuide: boolean;
  children: CategoryTreeNode[];
}

/** `GET /categories/{id}` (CategoryModel) — to'liq, tahrirlash uchun. */
export interface Category {
  id: string;
  parentId: string | null;
  name: string;
  nameRu: string;
  nameEn: string | null;
  nameKa: string | null;
  slug: string;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
  requiresCareGuide: boolean;
}

/** `POST /categories` (CreateCategoryCommand). */
export interface CreateCategoryRequest {
  name: string;
  nameRu: string;
  nameEn?: string | null;
  nameKa?: string | null;
  slug: string;
  description?: string | null;
  parentId?: string | null;
  sortOrder: number;
  requiresCareGuide: boolean;
}

/** `PUT /categories/{id}` (UpdateCategoryRequest). */
export interface UpdateCategoryRequest extends CreateCategoryRequest {
  isActive: boolean;
}

/** Backend AttributeType (enum raqam). */
export const AttributeType = {
  Text: 1,
  Number: 2,
  Boolean: 3,
  Select: 4,
} as const;
export type AttributeType = (typeof AttributeType)[keyof typeof AttributeType];

/** `POST/PUT /categories/.../attributes` — atribut yaratish/yangilash. */
export interface CategoryAttributeRequest {
  name: string;
  slug: string;
  type: AttributeType;
  options: string[];
  unit?: string | null;
  sortOrder: number;
  isRequired: boolean;
  isFilterable: boolean;
}

/** `GET /categories/{id}/attributes` — meros bilan (dinamik filtr/forma). */
export interface CategoryAttribute {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  type: AttributeType;
  options: string[];
  unit: string | null;
  sortOrder: number;
  isRequired: boolean;
  isFilterable: boolean;
}
