// Manzil kontraktlari (Gulafshan.API → Addresses).

/** `GET /addresses` element (AddressModel). */
export interface Address {
  id: string;
  label: string;
  cityId: string;
  cityName: string;
  regionName: string;
  district: string;
  street: string;
  houseNumber: string;
  entrance: string | null;
  floor: string | null;
  flat: string | null;
  doorphone: string | null;
  referencePoint: string | null;
  /** Xaritadan — ixtiyoriy. */
  latitude: number | null;
  longitude: number | null;
  isDefault: boolean;
  fullAddress: string;
}

/** `POST /addresses` (CreateAddressCommand) / `PUT /addresses/{id}` tanasi. */
export interface SaveAddressRequest {
  label: string;
  cityId: string;
  district: string;
  street: string;
  houseNumber: string;
  entrance?: string | null;
  floor?: string | null;
  flat?: string | null;
  doorphone?: string | null;
  referencePoint?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  isDefault?: boolean;
}
