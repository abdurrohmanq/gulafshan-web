// Manzil kontraktlari (Gulafshan.API → Customers/Addresses).

/** `GET /customers/addresses` element (AddressModel). */
export interface Address {
  id: string;
  label: string;
  cityId: string;
  cityName: string;
  regionName: string;
  district: string;
  street: string;
  houseNumber: string;
  referencePoint: string | null;
  isDefault: boolean;
}

/** `POST /customers/addresses` (CreateCustomerAddressCommand). */
export interface CreateAddressRequest {
  cityId: string;
  district: string;
  street: string;
  houseNumber: string;
  referencePoint?: string | null;
  label?: string | null;
}
