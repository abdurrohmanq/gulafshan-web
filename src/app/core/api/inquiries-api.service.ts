import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { PagedList } from './models/paging.models';
import { InquirySummary } from './models/inquiry.models';

/** Marketplace API — so'rovlar (savol-javob). */
@Injectable({ providedIn: 'root' })
export class InquiriesApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.marketplaceApiUrl}/inquiries`;

  /** `POST /inquiries/store/list` — sotuvchi do'koniga kelgan so'rovlar. */
  getStoreInquiries(): Observable<PagedList<InquirySummary>> {
    return this.http.post<PagedList<InquirySummary>>(`${this.baseUrl}/store/list`, { pageSize: 100 });
  }
}
