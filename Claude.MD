# Claude.MD — Gulafshan Web (Angular) Development Rules

Gulafshan marketplace'ning frontend'i. Backend: `Gulafshan.API` (marketplace) + `Gulafshan.Identity.API` (auth).
Dizayn manbasi: `Gulafshan-design/gulafshan/design_handoff/` (JSX namunalar + `tokens.css` + README).

## Stack (Non-negotiable)

- **Angular 22** — standalone komponentlar (NgModule YO'Q), **zoneless** (zone.js yo'q), **signals**.
- **Yangi control flow**: `@if` / `@for` / `@switch` — `*ngIf`/`*ngFor` ISHLATILMAYDI.
- **`inject()`** funksiyasi — constructor DI o'rniga.
- **TailwindCSS** + design tokenlar (`tailwind.config.js`). Inline `style=` YO'Q.
- **Typed Reactive Forms** (`NonNullableFormBuilder`) — template-driven forms YO'Q.
- **TypeScript strict** + `strictTemplates`.

---

## Arxitektura

```
src/app/
  core/        — singletonlar (providedIn: 'root'): auth, interceptorlar, guardlar,
                 API service'lar, modellar, config. Faqat bir marta yuklanadi.
  shared/      — qayta ishlatiladigan, holatsiz (stateless) UI: komponentlar
                 (button, card, input, badge...), pipe, directive, util. Biznesga bog'liq emas.
  layout/      — shelllar: customer-shell (header/footer), seller-shell (sidebar).
  features/    — lazy domenlar: auth, home, product, cart, search, favorites,
                 checkout, orders, seller/*. Har biri o'z routes faylida lazy yuklanadi.
```

**Path aliaslar** (tsconfig): `@core/*`, `@shared/*`, `@features/*`, `@layout/*`, `@env/*`.
Nisbiy `../../../` YO'Q — doim alias.

**Dependency yo'nalishi (STRICT):**
- `features` → `core` + `shared` ga bog'lanadi. Boshqa `features`ga bog'lanmaydi.
- `shared` → faqat `core`ga (yoki hech narsaga). `features`ni bilmaydi.
- `core` → hech kimga. Singletonlar va kontraktlar.
- `layout` → `core` + `shared`.

**Lazy loading:** har route `loadComponent`/`loadChildren` bilan. Eager import YO'Q (root shelldan tashqari).

---

## Komponent qoidalari

- Har komponent **standalone** (default) — `imports: [...]` da kerakli narsalar.
- Fayl nomlari Angular 22 konvensiyasi: `home.ts`, `home.html`, `home.scss` (`.component` suffiksi YO'Q).
- Klass nomi: `Home`, `ProductCard`, `CustomerShell` (`Component` suffiksisiz).
- Template **alohida `.html` faylda** (`templateUrl`). 5 qatordan oshsa inline qilinmaydi.
- **`changeDetection` qo'lda kerak emas** — zoneless + signals avtomatik optimal.
- Holat **signal** bilan: `signal()`, `computed()`, `linkedSignal()`. Komponent ichidagi
  mutable maydonlar `protected readonly x = signal(...)`.
- Inputlar/outputlar: `input()` / `output()` funksiyalari (`@Input()`/`@Output()` dekoratorlari YO'Q).
- Ko'rinish modeli `protected`, tashqi API `public`, ichki holat `private`.

## State management

- **Signal-based service'lar** — alohida state kutubxonasi (NgRx) shart emas, YAGNI.
- Global holat (savat, auth, wishlist) `providedIn: 'root'` service'da signal sifatida.
- Server holati: service metod `Observable` qaytaradi; komponent `subscribe` yoki signal'ga o'tkazadi.
- Cross-component holat — service signal'i orqali. `@Input` zanjiri bilan prop-drilling YO'Q.

## HTTP / API

- Har domen uchun `core/api/{domain}-api.service.ts` — typed metodlar, `HttpClient`.
- DTO modellar `core/api/models/` yoki feature ichida `*.models.ts` — `interface`.
- Base URL'lar `@env/environment` dan (`marketplaceApiUrl`, `identityApiUrl`). Hardcode YO'Q.
- Auth tokeni `authInterceptor` qo'shadi — har service'da qo'lda emas.
- Xatolar: HTTP error komponentda `error` callback'da ushlanadi, foydalanuvchiga toast/xabar.

## Styling

- **Faqat Tailwind utility klasslari** + design tokenlar (`tailwind.config.js`: `primary`, `neutral`,
  `terracotta`, `amber`, `sage`, `font-serif`/`font-sans`, `text-h1/h2/h3/body/small/price`,
  `rounded-{sm,md,lg,full}`, `shadow-{card,hover,dropdown}`, `duration-{fast,base}`).
- **Qoidalar (dizayndan):** yashil faqat interaktiv elementlarda; fon doim oq/iliq oq; gradient YO'Q.
- Murakkab takrorlanuvchi uslub — `@layer components` da yoki `shared` komponentda.
- Sarlavhalar `font-serif` (Lora), matn `font-sans` (Inter).
- **Mobile-first**: avval mobil, keyin `md:`/`lg:`. Mobilda bottom navigation.

## Forms

- `NonNullableFormBuilder` + typed `FormGroup`. `getRawValue()` typed.
- Validatsiya `Validators` bilan; xato xabarlari template'da `@if (control.touched && control.invalid)`.
- Submit'da `form.invalid` bo'lsa `markAllAsTouched()` + qaytish.

## Naming

- Service: `AuthService`, `CartService` — `Service` suffiksi.
- Guard: `authGuard`, `roleGuard(...)` — funksional (`CanActivateFn`).
- Interceptor: `authInterceptor` — funksional (`HttpInterceptorFn`).
- Signal: ot (`loading`, `currentUser`, `items`); computed ham ot.
- Til: UI matnlari **o'zbekcha**; kod (o'zgaruvchi, klass) inglizcha.

## What Claude must NEVER do

- `*ngIf`/`*ngFor`/`ngClass` ishlatmaslik — `@if`/`@for`/`[class.x]` bor.
- NgModule yaratmaslik — hammasi standalone.
- Constructor DI ishlatmaslik — `inject()`.
- `any` ishlatmaslik — aniq tip yoki `unknown`.
- Inline `style=` yoki hardcode rang (`#1B4332`) yozmaslik — token klasslar.
- Base URL yoki sirni hardcode qilmaslik — `@env`.
- Bitta katta komponentga hammasini tiqmaslik — mantiqiy bo'lib, `shared`ga ajratish.
- Dizayndan chetlashmaslik — `design_handoff` namunalari va `tokens.css` etalon.
