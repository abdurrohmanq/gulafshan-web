import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { DashboardPeriod, DashboardReport } from './models/dashboard.models';

/** Marketplace API — admin dashboard hisoboti (reports moduli). */
@Injectable({ providedIn: 'root' })
export class DashboardApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.marketplaceApiUrl}/reports`;

  /** `GET /reports/dashboard?period=` — davr bo'yicha to'liq dashboard hisoboti. */
  getDashboard(period: DashboardPeriod): Observable<DashboardReport> {
    return this.http.get<DashboardReport>(`${this.baseUrl}/dashboard`, { params: { period } });
  }
}
