// Lokal development muhiti. Portlar backend launchSettings.json'dan.
export const environment = {
  production: false,
  marketplaceApiUrl: 'https://localhost:7262/api/v1',
  identityApiUrl: 'https://localhost:7039/api/v1',
  // Yandex JavaScript API kaliti — xarita ko'rsatish uchun. Bo'sh bo'lsa xarita o'chiriladi.
  // (Geocoder kaliti serverda — backend proxy /geo/geocode, /geo/reverse.)
  yandexMapsApiKey: '979a797d-cf15-443e-8947-4b1dfa8af397',
};
