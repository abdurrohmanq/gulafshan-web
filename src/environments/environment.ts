// Production muhiti (default). Dev'da `environment.development.ts` bilan almashtiriladi
// (angular.json → fileReplacements).
export const environment = {
  production: true,
  // Marketplace API — mahsulot, savat, buyurtma, qidiruv va h.k.
  marketplaceApiUrl: 'https://api.gulafshan.uz/api/v1',
  // Identity API — auth (login, register, refresh, me).
  identityApiUrl: 'https://identity.gulafshan.uz/api/v1',
};
