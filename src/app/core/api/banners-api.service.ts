import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { ActiveBanner, AdminBanner, UpdateBannerRequest } from './models/banner.models';

/** Marketplace API — bosh sahifa bannerlari (public o'qish + admin boshqaruv). */
@Injectable({ providedIn: 'root' })
export class BannersApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.marketplaceApiUrl}/banners`;

  /** `GET /banners/active` — bosh sahifa uchun faol bannerlar. */
  getActive(): Observable<ActiveBanner[]> {
    return this.http.get<ActiveBanner[]>(`${this.baseUrl}/active`);
  }

  /** `GET /banners` — admin: barcha bannerlar. */
  list(): Observable<AdminBanner[]> {
    return this.http.get<AdminBanner[]>(this.baseUrl);
  }

  /** `POST /banners` — banner yaratadi (nofaol, rasmsiz). Id qaytaradi. */
  create(categoryId: string, title: string | null): Observable<string> {
    return this.http.post<string>(this.baseUrl, { categoryId, title });
  }

  /** `POST /banners/{id}/image` — banner rasmini yuklaydi. */
  uploadImage(id: string, file: File): Observable<void> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<void>(`${this.baseUrl}/${id}/image`, form);
  }

  /** `PUT /banners/{id}` — kategoriya, sarlavha, faollik, tartib. */
  update(id: string, body: UpdateBannerRequest): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/${id}`, body);
  }

  /** `DELETE /banners/{id}`. */
  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
