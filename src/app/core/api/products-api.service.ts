import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import {
  ProductSearchCriteria,
  ProductSearchResult,
} from './models/product-search.models';
import { AddVariantRequest, CreateProductRequest } from './models/product-write.models';

/** Marketplace API — mahsulot qidiruvi, detali va yaratish. */
@Injectable({ providedIn: 'root' })
export class ProductsApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.marketplaceApiUrl}/products`;

  /** `POST /products/search` — browse, qidiruv va facetlar. */
  search(criteria: ProductSearchCriteria): Observable<ProductSearchResult> {
    return this.http.post<ProductSearchResult>(`${this.baseUrl}/search`, criteria);
  }

  /** `POST /products` — yangi mahsulot (default variant + careGuide + atributlar). Id qaytaradi. */
  create(request: CreateProductRequest): Observable<string> {
    return this.http.post<string>(this.baseUrl, request);
  }

  /** `POST /products/{id}/variants` — qo'shimcha variant. */
  addVariant(productId: string, request: AddVariantRequest): Observable<string> {
    return this.http.post<string>(`${this.baseUrl}/${productId}/variants`, request);
  }
}
