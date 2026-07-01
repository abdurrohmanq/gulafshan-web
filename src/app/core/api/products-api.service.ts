import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, switchMap, of } from 'rxjs';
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
import { ProductListItem, ProductSummary } from './models/product.models';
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

  /** `GET /products/{id}/similar` — o'xshash mahsulotlar (ES more_like_this: nom/tavsif/kategoriya). */
  getSimilar(productId: string, size = 6): Observable<ProductSummary[]> {
    return this.http.get<ProductSummary[]>(`${this.baseUrl}/${productId}/similar?size=${size}`);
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

  /**
   * Slug bo'yicha mahsulot detali. Backend direct endpoint yo'q — list filter orqali ID topiladi.
   * Topilmasa null qaytaradi.
   */
  getBySlug(slug: string): Observable<ProductDetails | null> {
    const body = {
      filters: [{ field: 'Slug', logic: 'equals', value: slug, operator: 'and' }],
      pageSize: 1,
    };
    return this.http.post<PagedList<ProductListItem>>(`${this.baseUrl}/list`, body).pipe(
      switchMap((result) => {
        const id = result.data[0]?.id;
        if (!id) return of(null);
        return this.getById(id);
      }),
    );
  }

  /** `PUT /products/{id}` — mahsulotni yangilash. */
  update(id: string, request: UpdateProductRequest): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/${id}`, request);
  }

  /** `DELETE /products/{id}` — mahsulotni o'chirish. */
  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  /** `PUT /products/{id}/featured` — admin: "tavsiya etilamiz" belgisini o'rnatish/olib tashlash. */
  setFeatured(id: string, isFeatured: boolean): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/${id}/featured`, { isFeatured });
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
   * `POST /products/{id}/media` — rasm/video yuklash (multipart).
   * variantId berilsa, faqat shu variantga xos rasm bo'ladi; null = umumiy.
   * Yaratilgan media Id'sini qaytaradi.
   */
  uploadMedia(productId: string, file: File, variantId?: string | null): Observable<string> {
    const form = new FormData();
    form.append('file', file);
    const url = variantId
      ? `${this.baseUrl}/${productId}/media?variantId=${variantId}`
      : `${this.baseUrl}/${productId}/media`;
    return this.http.post<string>(url, form);
  }

  /**
   * `PUT /products/{productId}/media/{mediaId}/variant` — mavjud rasmni variantga biriktirish.
   * variantId = null → umumiyga qaytarish.
   */
  assignMediaToVariant(productId: string, mediaId: string, variantId: string | null): Observable<void> {
    return this.http.put<void>(
      `${this.baseUrl}/${productId}/media/${mediaId}/variant`,
      { variantId },
    );
  }
}
