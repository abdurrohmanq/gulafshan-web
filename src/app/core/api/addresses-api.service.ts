import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { Address, SaveAddressRequest } from './models/address.models';

/** Marketplace API — mijoz yetkazib berish manzillari. */
@Injectable({ providedIn: 'root' })
export class AddressesApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.marketplaceApiUrl}/addresses`;

  /** `GET /addresses` — joriy mijoz manzillari (default birinchi). */
  getMyAddresses(): Observable<Address[]> {
    return this.http.get<Address[]>(this.baseUrl);
  }

  /** `POST /addresses` — yangi manzil. Id qaytaradi. */
  create(request: SaveAddressRequest): Observable<string> {
    return this.http.post<string>(this.baseUrl, request);
  }

  /** `PUT /addresses/{id}` — manzilni tahrirlash. */
  update(id: string, request: SaveAddressRequest): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/${id}`, request);
  }

  /** `DELETE /addresses/{id}` — manzilni o'chirish. */
  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  /** `PUT /addresses/{id}/default` — asosiy manzil qilish. */
  setDefault(id: string): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/${id}/default`, {});
  }
}
