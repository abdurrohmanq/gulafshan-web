// Banner kontraktlari (Gulafshan.API → Banners). Bosh sahifa hero — kategoriyaga bog'lanadi.

/** `GET /banners/active` element (ActiveBannerModel) — bosh sahifa, public. */
export interface ActiveBanner {
  id: string;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  imageUrl: string;
  title: string | null;
}

/** `GET /banners` element (BannerModel) — admin (faol/nofaol). */
export interface AdminBanner {
  id: string;
  categoryId: string;
  categoryName: string;
  imageUrl: string;
  title: string | null;
  sortOrder: number;
  isActive: boolean;
}

/** `PUT /banners/{id}` tanasi. */
export interface UpdateBannerRequest {
  categoryId: string;
  title: string | null;
  isActive: boolean;
  sortOrder: number;
}
