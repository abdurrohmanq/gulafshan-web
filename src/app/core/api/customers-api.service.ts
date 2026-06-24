import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { Customer, UpdateCustomerRequest } from './models/customer.models';
import { Address, CreateAddressRequest } from './models/address.models';

/** Marketplace API — mijoz profili va manzillari. */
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

  /** `GET /customers/addresses` — joriy mijozning yetkazib berish manzillari. */
  getMyAddresses(): Observable<Address[]> {
    return this.http.get<Address[]>(`${this.baseUrl}/addresses`);
  }

  /** `POST /customers/addresses` — yangi manzil yaratish. Id qaytaradi. */
  createAddress(request: CreateAddressRequest): Observable<string> {
    return this.http.post<string>(`${this.baseUrl}/addresses`, request);
  }

  /** `GET /customers/{id}` — mijoz profili. */
  getById(customerId: string): Observable<Customer> {
    return this.http.get<Customer>(`${this.baseUrl}/${customerId}`);
  }

  /** `PUT /customers/{id}` — profilni yangilash (ism/familiya/otasining ismi). */
  update(customerId: string, request: UpdateCustomerRequest): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/${customerId}`, request);
  }
}
