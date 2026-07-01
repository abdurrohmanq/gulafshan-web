import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { PendingPayout } from './models/payout.models';

/** Marketplace API — sotuvchilarga to'lov (payout, admin tomoni, bank kanali). */
@Injectable({ providedIn: 'root' })
export class PayoutsApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.marketplaceApiUrl}/admin/payouts`;

  /** `GET /admin/payouts/pending` — Available daromadi bor sotuvchilar. */
  getPending(): Observable<PendingPayout[]> {
    return this.http.get<PendingPayout[]>(`${this.baseUrl}/pending`);
  }

  /** `POST /admin/payouts` — sotuvchining Available daromadlaridan payout yaratadi. Payout Id'sini qaytaradi. */
  create(sellerId: string): Observable<string> {
    return this.http.post<string>(this.baseUrl, { sellerId });
  }

  /** `PUT /admin/payouts/{id}/complete` — bank o'tkazmasi bajarilgach tasdiqlash. */
  complete(id: string, referenceNumber: string): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/${id}/complete`, { referenceNumber });
  }

  /** `PUT /admin/payouts/{id}/fail` — o'tkazma amalga oshmasa (daromadlar Available'ga qaytadi). */
  fail(id: string, reason: string): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/${id}/fail`, { reason });
  }
}
