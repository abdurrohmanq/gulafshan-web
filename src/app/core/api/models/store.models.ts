// Marketplace API do'kon kontraktlari (Gulafshan.API → Stores).

/** Backend `StoreModel` — do'kon detali (GetStores / GetStoreById). */
export interface StoreModel {
  id: string;
  name: string;
  description: string;
  slug: string;
  phoneNumber: string;
  email: string | null;
  about: string | null;
  isActive: boolean;
  logoUrl: string | null;
  logoThumbnailUrl: string | null;
  addressId: string;
  cityName: string;
  district: string;
  street: string;
  houseNumber: string;
}
