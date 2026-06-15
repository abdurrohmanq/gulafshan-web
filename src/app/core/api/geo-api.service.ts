import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { City, Country, Region } from './models/geo.models';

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
}
