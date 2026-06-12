import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { CategoryAttribute, CategoryTreeNode } from './models/category.models';

/** Marketplace API — kategoriyalar daraxti va dinamik atributlar. */
@Injectable({ providedIn: 'root' })
export class CategoriesApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.marketplaceApiUrl}/categories`;

  /** `GET /categories/tree` — to'liq ierarxik daraxt. */
  getTree(): Observable<CategoryTreeNode[]> {
    return this.http.get<CategoryTreeNode[]>(`${this.baseUrl}/tree`);
  }

  /** `GET /categories/{id}/attributes` — meros bilan (filtr paneli / mahsulot formasi). */
  getAttributes(categoryId: string): Observable<CategoryAttribute[]> {
    return this.http.get<CategoryAttribute[]>(`${this.baseUrl}/${categoryId}/attributes`);
  }
}
