import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { CreateRefundRequest, Refund, RefundStatus } from './models/refund.models';

/** Marketplace API — qaytarish (refund) so'rovlari: mijoz yaratadi, seller/admin ko'rib chiqadi. */
@Injectable({ providedIn: 'root' })
export class RefundsApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.marketplaceApiUrl}/refunds`;

  /** `POST /refunds` — mijoz refund so'rovi. Yaratilgan refund Id'sini qaytaradi. */
  create(body: CreateRefundRequest): Observable<string> {
    return this.http.post<string>(this.baseUrl, body);
  }

  /** `POST /refunds/{id}/media` — isbot rasm/video yuklash (multipart). */
  uploadMedia(id: string, file: File): Observable<string> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<string>(`${this.baseUrl}/${id}/media`, form);
  }

  /** `GET /refunds/mine` — joriy mijozning refund so'rovlari. */
  getMine(): Observable<Refund[]> {
    return this.http.get<Refund[]>(`${this.baseUrl}/mine`);
  }

  /** `GET /refunds` — seller o'z do'koni, admin barcha refundlarni ko'radi (status ixtiyoriy). */
  getAll(status: RefundStatus | null = null): Observable<Refund[]> {
    const query = status ? `?status=${status}` : '';
    return this.http.get<Refund[]>(`${this.baseUrl}${query}`);
  }

  /** `PUT /refunds/{id}/approve` — refundni tasdiqlash (pul qaytadi). */
  approve(id: string, note: string | null): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/${id}/approve`, { note });
  }

  /** `PUT /refunds/{id}/reject` — refundni rad etish (sabab majburiy). */
  reject(id: string, note: string): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/${id}/reject`, { note });
  }

  /** `PUT /refunds/{id}/received` — tovar qabul qilindi → pul mijozga qaytadi (reverse). */
  confirmReceived(id: string): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/${id}/received`, {});
  }
}
