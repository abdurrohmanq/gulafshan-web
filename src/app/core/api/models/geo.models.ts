// Geo kontraktlari (Gulafshan.API → Geo). Manzil formasi: davlat → viloyat → shahar/tuman.

export interface Country {
  id: string;
  name: string;
  nameRu: string;
  nameEn: string;
  code: string;
}

export interface Region {
  id: string;
  countryId: string;
  name: string;
  nameRu: string;
  nameEn: string;
  code: string;
}

export interface City {
  id: string;
  regionId: string;
  name: string;
  nameRu: string;
  nameEn: string;
  code: string;
}
