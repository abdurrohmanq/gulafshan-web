import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { Cart } from './models/cart.models';

/** Marketplace API — savat (auth talab qilinadi). */
@Injectable({ providedIn: 'root' })
export class CartApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.marketplaceApiUrl}/cart`;

  /** `GET /cart` — joriy foydalanuvchi savati. */
  getCart(): Observable<Cart> {
    return this.http.get<Cart>(this.baseUrl);
  }

  /** `POST /cart/items` — savatga variant qo'shish. */
  addItem(variantId: string, quantity = 1): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/items`, { productVariantId: variantId, quantity });
  }

  /** `PUT /cart/items/{variantId}` — qator miqdorini o'zgartirish. */
  updateQuantity(variantId: string, quantity: number): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/items/${variantId}`, { quantity });
  }

  /** `DELETE /cart/items/{variantId}` — qatorni savatdan o'chirish. */
  removeItem(variantId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/items/${variantId}`);
  }

  /** `DELETE /cart` — savatni butunlay tozalash. */
  clear(): Observable<void> {
    return this.http.delete<void>(this.baseUrl);
  }
}
