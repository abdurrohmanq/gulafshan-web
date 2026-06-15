import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import {
  ProductSearchCriteria,
  ProductSearchResult,
} from './models/product-search.models';
import {
  AddVariantRequest,
  CreateProductRequest,
  UpdateProductRequest,
  UpdateVariantRequest,
} from './models/product-write.models';
import { PagedList } from './models/paging.models';
import { ProductListItem } from './models/product.models';
import { ProductDetails } from './models/product-detail.models';

interface ListFilter {
  field: string;
  logic: string;
  value: string;
  operator: string;
}

/** Seller mahsulotlar ro'yxati so'rovi (server qidiruv + pagination). */
export interface ProductListQuery {
  storeId: string;
  search?: string;
  minPrice?: number | null;
  maxPrice?: number | null;
  /** 1-based UI sahifa. */
  page: number;
  pageSize: number;
}

/** Marketplace API — mahsulot qidiruvi, detali va yaratish. */
@Injectable({ providedIn: 'root' })
export class ProductsApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.marketplaceApiUrl}/products`;

  /** `POST /products/search` — browse, qidiruv va facetlar. */
  search(criteria: ProductSearchCriteria): Observable<ProductSearchResult> {
    return this.http.post<ProductSearchResult>(`${this.baseUrl}/search`, criteria);
  }

  /**
   * `POST /products/list` — do'kon mahsulotlari (server qidiruv + pagination).
   * `StoreId equals` + (nom bo'yicha) `Name contains` filtrlari, narx oralig'i, sahifalash.
   * `logic` = taqqoslash, `operator` = and/or. Backend `page` 0-based (UI 1-based dan ayiriladi).
   */
  listByStore(query: ProductListQuery): Observable<PagedList<ProductListItem>> {
    const filters: ListFilter[] = [
      { field: 'StoreId', logic: 'equals', value: query.storeId, operator: 'and' },
    ];
    if (query.search?.trim()) {
      filters.push({ field: 'Name', logic: 'contains', value: query.search.trim(), operator: 'and' });
    }

    const body: Record<string, unknown> = {
      filters,
      page: Math.max(0, query.page - 1),
      pageSize: query.pageSize,
    };
    if (query.minPrice != null) body['minPrice'] = query.minPrice;
    if (query.maxPrice != null) body['maxPrice'] = query.maxPrice;

    return this.http.post<PagedList<ProductListItem>>(`${this.baseUrl}/list`, body);
  }

  /** `POST /products/list` — admin: barcha do'konlar mahsulotlari (nom bo'yicha qidiruv + pagination). */
  listAll(search: string, page: number, pageSize: number): Observable<PagedList<ProductListItem>> {
    const body: Record<string, unknown> = { page: Math.max(0, page - 1), pageSize };
    const term = search.trim();
    if (term) {
      body['filters'] = [{ field: 'Name', logic: 'contains', value: term, operator: 'and' }];
    }
    return this.http.post<PagedList<ProductListItem>>(`${this.baseUrl}/list`, body);
  }

  /** `GET /products/{id}` — to'liq detal (media, variantlar, careGuide). */
  getById(id: string): Observable<ProductDetails> {
    return this.http.get<ProductDetails>(`${this.baseUrl}/${id}`);
  }

  /** `PUT /products/{id}` — mahsulotni yangilash. */
  update(id: string, request: UpdateProductRequest): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/${id}`, request);
  }

  /** `DELETE /products/{id}` — mahsulotni o'chirish. */
  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  /** `DELETE /products/{id}/media/{mediaId}` — rasmni o'chirish. */
  deleteMedia(productId: string, mediaId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${productId}/media/${mediaId}`);
  }

  /** `PUT /products/{id}/media/{mediaId}/primary` — asosiy rasmni o'rnatish. */
  setPrimaryMedia(productId: string, mediaId: string): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/${productId}/media/${mediaId}/primary`, {});
  }

  /** `POST /products` — yangi mahsulot (default variant + careGuide + atributlar). Id qaytaradi. */
  create(request: CreateProductRequest): Observable<string> {
    return this.http.post<string>(this.baseUrl, request);
  }

  /** `POST /products/{id}/variants` — qo'shimcha variant. */
  addVariant(productId: string, request: AddVariantRequest): Observable<string> {
    return this.http.post<string>(`${this.baseUrl}/${productId}/variants`, request);
  }

  /** `PUT /products/variants/{variantId}` — variantni yangilash. */
  updateVariant(variantId: string, request: UpdateVariantRequest): Observable<void> {
    return this.http.put<void>(`${environment.marketplaceApiUrl}/products/variants/${variantId}`, request);
  }

  /** `DELETE /products/variants/{variantId}` — variantni o'chirish. */
  removeVariant(variantId: string): Observable<void> {
    return this.http.delete<void>(`${environment.marketplaceApiUrl}/products/variants/${variantId}`);
  }

  /**
   * `POST /products/{id}/media` — rasm/video yuklash (multipart). Birinchi rasm avtomatik
   * asosiy (primary) bo'ladi. Yaratilgan media Id'sini qaytaradi.
   */
  uploadMedia(productId: string, file: File): Observable<string> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<string>(`${this.baseUrl}/${productId}/media`, form);
  }
}
