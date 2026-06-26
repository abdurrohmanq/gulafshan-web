// Mijoz kontraktlari (Gulafshan.API → Customers).

/** `GET /customers/{id}` (CustomerModel). */
export interface Customer {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  middleName: string | null;
  addressId: string | null;
}

/** `PUT /customers/{id}` (UpdateCustomerRequest). */
export interface UpdateCustomerRequest {
  firstName: string;
  lastName: string;
  middleName?: string | null;
}

/** `POST /customers/admin/list` element (AdminCustomerModel) — admin paneli. */
export interface AdminCustomer {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  middleName: string | null;
  orderCount: number;
  createdAt: string;
}
