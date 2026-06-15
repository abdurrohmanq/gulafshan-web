// Do'kon yaratish kontraktlari (Gulafshan.API → CreateStore).

/** Do'kon manzili (StoreAddressData). */
export interface StoreAddressData {
  cityId: string;
  district: string;
  street: string;
  houseNumber: string;
  referencePoint?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

/** `POST /stores` (CreateStoreCommand) — yaratilgan do'kon Id'sini qaytaradi. */
export interface CreateStoreRequest {
  name: string;
  description: string;
  slug: string;
  phoneNumber: string;
  email?: string | null;
  about?: string | null;
  address: StoreAddressData;
}
