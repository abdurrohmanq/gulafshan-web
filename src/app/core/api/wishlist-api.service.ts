import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';

/** Marketplace API — sevimlilar (wishlist). Backend faqat mahsulot Id'lari bilan ishlaydi. */
@Injectable({ providedIn: 'root' })
export class WishlistApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.marketplaceApiUrl}/wishlists`;

  /** `GET /wishlists` — joriy mijozning sevimli mahsulot Id'lari (yangi qo'shilgani birinchi). */
  getIds(): Observable<string[]> {
    return this.http.get<string[]>(this.baseUrl);
  }

  /** `POST /wishlists/{productId}` — sevimlilarga qo'shish. */
  add(productId: string): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/${productId}`, {});
  }

  /** `DELETE /wishlists/{productId}` — sevimlilardan olib tashlash. */
  remove(productId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${productId}`);
  }
}
