import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, of } from 'rxjs';
import { environment } from '@env/environment';
import { City, Country, GeocodeResult, Region } from './models/geo.models';

/** Marketplace API — geografiya: davlat → viloyat → shahar/tuman (manzil formasi). */
@Injectable({ providedIn: 'root' })
export class GeoApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.marketplaceApiUrl}/geo`;

  getCountries(): Observable<Country[]> {
    return this.http.get<Country[]>(`${this.baseUrl}/countries`);
  }

  getRegions(countryId: string): Observable<Region[]> {
    return this.http.get<Region[]>(`${this.baseUrl}/countries/${countryId}/regions`);
  }

  getCities(regionId: string): Observable<City[]> {
    return this.http.get<City[]>(`${this.baseUrl}/regions/${regionId}/cities`);
  }

  /** `GET /geo/geocode?q=` — manzil matni → koordinata + komponentlar (backend Yandex proxy). */
  geocode(query: string): Observable<GeocodeResult | null> {
    return this.http
      .get<GeocodeResult>(`${this.baseUrl}/geocode`, { params: { q: query } })
      .pipe(catchError(() => of(null)));
  }

  /** `GET /geo/reverse?lat=&lng=` — koordinata → manzil komponentlari (backend Yandex proxy). */
  reverseGeocode(lat: number, lng: number): Observable<GeocodeResult | null> {
    return this.http
      .get<GeocodeResult>(`${this.baseUrl}/reverse`, { params: { lat, lng } })
      .pipe(catchError(() => of(null)));
  }
}
