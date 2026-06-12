# Backend ↔ Design Endpoint Mapping

Har dizayn ekrani (`design_handoff/`) qaysi backend endpointini ishlatadi.
Ikki backend: **Identity API** (`identityApiUrl`) — auth · **Marketplace API** (`marketplaceApiUrl`) — qolgani.

> Barcha yo'llar `/api/v1` prefiksidan keyin. Mutatsiyalar `Authorization: Bearer` talab qiladi.

---

## Auth (Identity API) — `login.html`, `register.html`

| Amal | Endpoint |
|---|---|
| Kirish | `POST /auth/login` → `{ accessToken, refreshToken, accessTokenExpiresAtUtc }` |
| Ro'yxatdan o'tish | `POST /auth/register` |
| Token yangilash | `POST /auth/refresh-token` |
| Joriy foydalanuvchi | `GET /users/me` |
| Parolni unutdim / tiklash | `POST /auth/forgot-password` · `POST /auth/reset-password` |
| Google bilan kirish | `POST /auth/google` |
| Chiqish | `POST /auth/logout` (+ client token tozalash) |

---

## Customer tomoni

### Bosh sahifa — `home-page.jsx`
| Bo'lim | Endpoint |
|---|---|
| Kategoriya chiplari | `GET /categories/tree` |
| "Yangi kelganlar" grid | `POST /products/search` (`{ sort: "Newest", pageSize: 10 }`) |
| "Ko'p sotilganlar" grid | `POST /products/search` (`{ sort: "Popular" }`) |
| Do'konlar qatori | `GET /stores` (list) |

### Mahsulot sahifasi — `product-page.jsx`
| Bo'lim | Endpoint |
|---|---|
| Mahsulot (variant, media, careGuide) | `GET /products/{id}` ⚠️ slug→id kerak (pastga qarang) |
| Parvarish tab | yuqoridagi `careGuide` (product detail ichida) |
| Xususiyatlar tab (atributlar) | product detail + `GET /categories/{categoryId}/attributes` (label/birlik) |
| Sharhlar tab | `POST /products/{id}/reviews/list` |
| Savatga qo'shish | `POST /cart/items` (`{ productVariantId, quantity }`) |
| Sevimliga | `POST /wishlists/{productId}` · `DELETE /wishlists/{productId}` |
| Sotuvchiga savol | `POST /inquiries` (`{ productId, content }`) |

### Savat — `cart-page.jsx`
| Amal | Endpoint |
|---|---|
| Savatni olish (do'kon bo'yicha guruhlash client'da) | `GET /cart` |
| Miqdor o'zgartirish | `PUT /cart/items/{variantId}` |
| O'chirish / tozalash | `DELETE /cart/items/{variantId}` · `DELETE /cart` |
| **Mehmon savati** (localStorage) | `POST /cart/preview` (`{ variantIds: [...] }`, public) |
| Buyurtma berish | pastdagi Checkout |

### Qidiruv — `search-page.jsx`
| Bo'lim | Endpoint |
|---|---|
| Autocomplete + natijalar | `POST /products/search` (text, filtrlar, sort, page) |
| Filtr sidebar (narx/care/stok/rating) | search javobidagi **facets** (`PriceRange`, `Difficulty`, `LightNeed`, `Watering`, `PetSafeCount`, `InStockCount`) |
| Dinamik atribut filtrlari | search facets `Attributes` (slug→qiymatlar) + ko'rsatkich `GET /categories/{id}/attributes` |
| Kategoriya filtri | `GET /categories/tree` + `criteria.categoryId` |

### Checkout (savatdan keyin)
| Bo'lim | Endpoint |
|---|---|
| Manzil formasi kaskadi | `GET /geo/countries` → `/countries/{id}/regions` → `/regions/{id}/cities` |
| Buyurtma berish | `POST /orders` (`{ shippingAddressId, paymentMethod, customerNote }`) |
| To'lov holati | `GET /orders/{id}/payments` |

### Buyurtmalarim
| Amal | Endpoint |
|---|---|
| Ro'yxat | `POST /orders/list` (paged) |
| Detal | `GET /orders/{id}` |
| Bekor qilish | `POST /orders/{id}/cancel` |

### Sevimlilar — `favorites-page.jsx`
| Amal | Endpoint |
|---|---|
| Ro'yxat | ⚠️ **GetMyWishlist yo'q** (pastga qarang) |
| Qo'shish/o'chirish | `POST` / `DELETE /wishlists/{productId}` |

### Sharhlarim / savol-javoblarim
| Amal | Endpoint |
|---|---|
| Sharh qoldirish (yetkazilgandan keyin) | `POST /reviews` (`{ orderItemId, rating, comment }`) |
| Mening sharhlarim | `POST /reviews/my/list` |
| Savol-javoblarim | `POST /inquiries/my/list` · `GET /inquiries/{id}` · `POST /inquiries/{id}/messages` · `POST /inquiries/{id}/read` |

---

## Seller tomoni

### "Sotuvchi bo'lish" wizard — `seller-wizard-steps.jsx`
| Qadam | Endpoint |
|---|---|
| Shaxsiy / Do'kon / Manzil | `GET /geo/*` (manzil kaskadi) |
| Yuborish (do'kon + seller) | `POST /stores` (manzil bilan) → `POST /sellers` (`storeId` bilan) |
| Do'kon logosi | `POST /stores/logo` (multipart) |

### Seller panel + Dashboard — `seller-dashboard.jsx`
| Stat | Endpoint |
|---|---|
| Yangi buyurtmalar | `POST /orders/store-items/list` (status filtri) |
| Javobsiz savollar | `POST /inquiries/store/list` |
| Faol mahsulotlar | `POST /products/list` (store filtri) |
| Bugungi savdo + trend | ⚠️ **Dashboard stats endpoint yo'q** (pastga qarang) |

### Mahsulot qo'shish wizardi — `seller-product-wizard.jsx`
| Qadam | Endpoint |
|---|---|
| Kategoriya kaskadi | `GET /categories/tree` |
| Asosiy + variant + careGuide + atributlar | `POST /products` (`{ ..., pricing, careGuide, attributes }`) |
| Qo'shimcha variantlar | `POST /products/{id}/variants` |
| Media (drag-drop) | `POST /products/{id}/media` (multipart) |
| Dinamik atribut forma | `GET /categories/{categoryId}/attributes` |
| Tahrirlash / stok | `PUT /products/variants/{id}` · `PUT /products/variants/{id}/stock` · `/active` |

### Buyurtmalar — `seller-orders.jsx`
| Amal | Endpoint |
|---|---|
| Status tablari (Yangi/Tayyorlanmoqda/...) | `POST /orders/store-items/list` |
| Qabul / Jo'natish / Yetkazish / Bekor | `PUT /orders/items/{id}/status` (`{ targetStatus, trackingNumber }`) |

### Ommaviy do'kon sahifasi — `seller-store-page.jsx` (`/store/{slug}`)
| Bo'lim | Endpoint |
|---|---|
| Do'kon profili | ⚠️ **GetStoreBySlug yo'q** — hozir `GET /stores/{id}` |
| Mahsulot grid | `POST /products/search` (`{ storeId }`) |
| Do'kon reytingi (★4.8, 126 sharh) | ⚠️ **Store-level reviews yo'q** (faqat product reviews) |

---

## ⚠️ Backend kamchiliklari (UI uchun kerak, hali yozilmagan)

Mapping davomida aniqlangan — backend tomonda qo'shilishi kerak:

1. **GetMyWishlist** query — sevimlilar sahifasi mahsulotlar ro'yxatini talab qiladi (hozir faqat Add/Remove bor).
2. **GetProductBySlug** — mahsulot URL'lari slug bilan (`/product/{slug}`); hozir `GetProductById` faqat Guid.
3. **GetStoreBySlug** — ommaviy do'kon `/store/{slug}`; hozir Guid bo'yicha.
4. **Customer address CRUD** — checkout uchun saqlangan manzillar (qo'shish/tahrirlash/default); hozir Address faqat Store bilan inline yaratiladi.
5. **Seller dashboard stats** — bugungi savdo + trend, agregatlar bitta endpointda.
6. **Store-level reviews/rating** — do'kon sahifasi do'kon reytingini ko'rsatadi; hozir faqat product reviews.
7. **Checkout: yangi customer oqimi** — `PlaceOrder` mavjud Customer talab qiladi (`Customer.ProfileRequired`); frontend checkout'da avval `POST /customers` chaqiradi (lazy customer).

> Bular UI qurish davomida backend follow-up sifatida hal qilinadi.
