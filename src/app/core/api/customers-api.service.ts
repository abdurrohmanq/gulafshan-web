import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { PagedList } from './models/paging.models';
import { AdminCustomer, Customer, UpdateCustomerRequest } from './models/customer.models';

/** Marketplace API — mijoz profili. */
@Injectable({ providedIn: 'root' })
export class CustomersApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.marketplaceApiUrl}/customers`;

  /** `GET /customers/user/{userId}` — userId bo'yicha mijoz Id'si. */
  getIdByUserId(userId: string): Observable<string> {
    return this.http.get<string>(`${this.baseUrl}/user/${userId}`);
  }

  /** `POST /customers` — mijoz profili yaratish (checkout'dan oldin). Id qaytaradi. */
  create(firstName: string, lastName: string, middleName?: string | null): Observable<string> {
    return this.http.post<string>(this.baseUrl, { firstName, lastName, middleName: middleName ?? null });
  }

  /** `GET /customers/{id}` — mijoz profili. */
  getById(customerId: string): Observable<Customer> {
    return this.http.get<Customer>(`${this.baseUrl}/${customerId}`);
  }

  /** `PUT /customers/{id}` — profilni yangilash (ism/familiya/otasining ismi). */
  update(customerId: string, request: UpdateCustomerRequest): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/${customerId}`, request);
  }

  /** `POST /customers/admin/list` — admin: barcha xaridorlar (ism bo'yicha qidiruv). */
  getAllCustomers(search: string, page: number, pageSize: number): Observable<PagedList<AdminCustomer>> {
    const body: Record<string, unknown> = { page: Math.max(0, page - 1), pageSize };
    if (search.trim()) {
      body['filters'] = [{ field: 'FirstName', logic: 'contains', value: search.trim(), operator: 'and' }];
    }
    return this.http.post<PagedList<AdminCustomer>>(`${this.baseUrl}/admin/list`, body);
  }
}
