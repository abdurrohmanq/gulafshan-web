import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import {
  Category,
  CategoryAttribute,
  CategoryAttributeRequest,
  CategoryTreeNode,
  CreateCategoryRequest,
  UpdateCategoryRequest,
} from './models/category.models';

/** Marketplace API — kategoriyalar daraxti, dinamik atributlar va admin CRUD. */
@Injectable({ providedIn: 'root' })
export class CategoriesApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.marketplaceApiUrl}/categories`;

  /** `GET /categories/tree` — to'liq ierarxik daraxt. */
  getTree(): Observable<CategoryTreeNode[]> {
    return this.http.get<CategoryTreeNode[]>(`${this.baseUrl}/tree`);
  }

  /** `GET /categories/{id}` — bitta kategoriya (tahrirlash uchun to'liq). */
  getById(id: string): Observable<Category> {
    return this.http.get<Category>(`${this.baseUrl}/${id}`);
  }

  /** `POST /categories` — yangi kategoriya. Id qaytaradi. */
  create(request: CreateCategoryRequest): Observable<string> {
    return this.http.post<string>(this.baseUrl, request);
  }

  /** `PUT /categories/{id}` — kategoriyani yangilash. */
  update(id: string, request: UpdateCategoryRequest): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/${id}`, request);
  }

  /** `DELETE /categories/{id}` — o'chirish (bola yoki mahsuloti bo'lsa 409). */
  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  /** `GET /categories/{id}/attributes` — meros bilan (filtr paneli / mahsulot formasi). */
  getAttributes(categoryId: string): Observable<CategoryAttribute[]> {
    return this.http.get<CategoryAttribute[]>(`${this.baseUrl}/${categoryId}/attributes`);
  }

  /** `POST /categories/{categoryId}/attributes` — yangi atribut. Id qaytaradi. */
  createAttribute(categoryId: string, request: CategoryAttributeRequest): Observable<string> {
    return this.http.post<string>(`${this.baseUrl}/${categoryId}/attributes`, request);
  }

  /** `PUT /categories/attributes/{id}` — atributni yangilash. */
  updateAttribute(id: string, request: CategoryAttributeRequest): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/attributes/${id}`, request);
  }

  /** `DELETE /categories/attributes/{id}` — atributni o'chirish. */
  deleteAttribute(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/attributes/${id}`);
  }
}
