import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';

/** `GET /payme/checkout/{orderId}` javobi. */
interface PaymeCheckoutUrl {
  url: string;
}

/** Marketplace API — Payme to'lov (checkout URL olish). */
@Injectable({ providedIn: 'root' })
export class PaymeApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.marketplaceApiUrl}/payme`;

  /** Buyurtma uchun Payme to'lov sahifasi URL'ini oladi (mijoz shu yerga yo'naltiriladi). */
  getCheckoutUrl(orderId: string, language: string): Observable<PaymeCheckoutUrl> {
    return this.http.get<PaymeCheckoutUrl>(
      `${this.baseUrl}/checkout/${orderId}?language=${encodeURIComponent(language)}`,
    );
  }
}
