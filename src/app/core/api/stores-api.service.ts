import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '@env/environment';
import { PagedList } from './models/paging.models';
import { StoreModel } from './models/store.models';
import { CreateStoreRequest } from './models/store-write.models';

/** Marketplace API — do'konlar. */
@Injectable({ providedIn: 'root' })
export class StoresApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.marketplaceApiUrl}/stores`;

  /** `POST /stores` — yangi do'kon (manzili bilan). Yaratilgan do'kon Id'sini qaytaradi. */
  create(request: CreateStoreRequest): Observable<string> {
    return this.http.post<string>(this.baseUrl, request);
  }

  /**
   * Slug bo'yicha do'kon. Alohida endpoint yo'q — `POST /stores/list` generic
   * filtri orqali (`Slug == value`). Topilmasa `null`.
   */
  getBySlug(slug: string): Observable<StoreModel | null> {
    const body = { field: 'Slug', logic: 'equals', value: slug, page: 0, pageSize: 1 };
    return this.http
      .post<PagedList<StoreModel>>(`${this.baseUrl}/list`, body)
      .pipe(map((result) => result.data[0] ?? null));
  }
}
