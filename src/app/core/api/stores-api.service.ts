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

  /** `GET /stores/{id}` — Id bo'yicha do'kon ma'lumotlari. */
  getById(id: string): Observable<StoreModel> {
    return this.http.get<StoreModel>(`${this.baseUrl}/${id}`);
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

  /** `POST /stores/list` — admin: do'konlar (faollik holati ixtiyoriy + nom bo'yicha qidiruv). */
  list(
    active: boolean | null,
    search: string,
    page: number,
    pageSize: number,
  ): Observable<PagedList<StoreModel>> {
    const filters: Record<string, string>[] = [];
    if (active !== null) {
      filters.push({ field: 'IsActive', logic: 'equals', value: String(active), operator: 'and' });
    }
    if (search.trim()) {
      filters.push({ field: 'Name', logic: 'contains', value: search.trim(), operator: 'and' });
    }

    const body: Record<string, unknown> = { page: Math.max(0, page - 1), pageSize };
    if (filters.length > 0) body['filters'] = filters;

    return this.http.post<PagedList<StoreModel>>(`${this.baseUrl}/list`, body);
  }

  /** `POST /stores/logo` — do'kon logosini yuklash. `multipart/form-data`. */
  uploadLogo(file: File): Observable<string> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<string>(`${this.baseUrl}/logo`, form);
  }

  /** `DELETE /stores/logo` — do'kon logosini o'chirish. */
  deleteLogo(): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/logo`);
  }

  /** `POST /stores/cover` — do'kon sahifasi orqa fon (cover) rasmini yuklash. `multipart/form-data`. */
  uploadCover(file: File): Observable<void> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<void>(`${this.baseUrl}/cover`, form);
  }

  /** `DELETE /stores/cover` — orqa fon rasmini o'chirish. */
  deleteCover(): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/cover`);
  }
}
