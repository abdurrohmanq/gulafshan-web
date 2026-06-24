// Production muhiti (default). Dev'da `environment.development.ts` bilan almashtiriladi
// (angular.json → fileReplacements).
export const environment = {
  production: true,
  // Marketplace API — mahsulot, savat, buyurtma, qidiruv va h.k.
  marketplaceApiUrl: 'https://api.gulafshan.uz/api/v1',
  // Identity API — auth (login, register, refresh, me).
  identityApiUrl: 'https://identity.gulafshan.uz/api/v1',
  // Yandex JavaScript API kaliti — xarita ko'rsatish uchun. Bo'sh bo'lsa xarita o'chiriladi.
  // (Geocoder kaliti serverda — backend proxy /geo/geocode, /geo/reverse.)
  yandexMapsApiKey: '979a797d-cf15-443e-8947-4b1dfa8af397',
};
