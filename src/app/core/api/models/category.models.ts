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

/** Backend AttributeType (enum raqam). */
export const AttributeType = {
  Text: 1,
  Number: 2,
  Boolean: 3,
  Select: 4,
} as const;
export type AttributeType = (typeof AttributeType)[keyof typeof AttributeType];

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
