import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { SellerBalance, SellerEarning } from './models/earning.models';

/** Marketplace API — sotuvchi daromadi (ledger) va balansi. */
@Injectable({ providedIn: 'root' })
export class EarningsApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.marketplaceApiUrl;

  /** `GET /seller/balance` — Held / Available / PaidOut jami. */
  getBalance(): Observable<SellerBalance> {
    return this.http.get<SellerBalance>(`${this.baseUrl}/seller/balance`);
  }

  /** `GET /seller/earnings` — daromad qatorlari (eng yangi birinchi). */
  getEarnings(page = 1, pageSize = 30): Observable<SellerEarning[]> {
    return this.http.get<SellerEarning[]>(
      `${this.baseUrl}/seller/earnings?page=${page}&pageSize=${pageSize}`,
    );
  }
}
