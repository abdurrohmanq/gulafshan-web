import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, finalize, map, shareReplay, switchMap, tap } from 'rxjs';
import { environment } from '@env/environment';
import { AuthenticateRequest, AuthTokens, CurrentUser, LoginRequest, UserRole } from './auth.models';
import { TokenStorage } from './token-storage.service';

/**
 * Identity API bilan autentifikatsiya. Token holati TokenStorage'da, foydalanuvchi
 * profili signal'da. Marketplace API chaqiruvlariga token AuthInterceptor qo'shadi.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly tokens = inject(TokenStorage);
  private readonly router = inject(Router);

  private readonly authUrl = `${environment.identityApiUrl}/auth`;
  private readonly usersUrl = `${environment.identityApiUrl}/users`;

  readonly currentUser = signal<CurrentUser | null>(null);
  readonly isAuthenticated = computed(() => this.tokens.accessToken() !== null);
  readonly isSeller = computed(
    () => this.currentUser()?.roles.includes(UserRole.Seller) ?? false,
  );

  /**
   * Access token ichida `storeId` claim bormi. Marketplace WorkContext aynan shu claim'ni
   * o'qiydi — `isSeller()` esa `/users/me`'dan keladi (admin tasdiqlashidan keyin token
   * yangilanmasa ham `true` bo'lib qoladi). Sotuvchi claim'lari token'da borligini
   * tekshirish uchun shu signal ishlatiladi.
   */
  readonly tokenHasSellerClaims = computed(
    () => this.decodeClaims(this.tokens.accessToken())?.['storeId'] != null,
  );
  readonly isAdmin = computed(
    () => this.currentUser()?.roles.includes(UserRole.Admin) ?? false,
  );
  readonly isSuperAdmin = computed(
    () => this.currentUser()?.roles.includes(UserRole.SuperAdmin) ?? false,
  );
  /** Admin paneliga kira oladigan foydalanuvchi (Admin yoki SuperAdmin). */
  readonly isAdminPanelUser = computed(() => this.isAdmin() || this.isSuperAdmin());

  /** Email + parol orqali kirish (admin paneli). Identity `/auth/login`. */
  login(request: LoginRequest): Observable<AuthTokens> {
    return this.http.post<AuthTokens>(`${this.authUrl}/login`, request).pipe(
      tap((tokens) => this.tokens.setTokens(tokens)),
      switchMap((tokens) => this.loadCurrentUser().pipe(map(() => tokens))),
    );
  }

  /** Telefon raqam orqali kirish/ro'yxatdan o'tish. Parol yo'q. */
  startTelegramLogin(request: AuthenticateRequest): Observable<{ session: string; telegramUrl: string; expiresInSeconds: number }> {
    return this.http.post<{ session: string; telegramUrl: string; expiresInSeconds: number }>(`${this.authUrl}/telegram/start`, request);
  }

  completeTelegramLogin(session: string): Observable<AuthTokens | null> {
    return this.http.post<AuthTokens>(`${this.authUrl}/telegram/complete`, { session }, { observe: 'response' }).pipe(
      switchMap((response) => {
        const tokens = response.body;
        if (response.status === 202 || !tokens) return [null];
        this.tokens.setTokens(tokens);
        return this.loadCurrentUser().pipe(map(() => tokens));
      }),
    );
  }

  /** Bir vaqtda kelgan 401'lar uchun yagona refresh oqimi (token rotatsiyasi poygasi oldini oladi). */
  private refreshInFlight: Observable<AuthTokens> | null = null;

  /** Access token (1 kun) muddati o'tganda — refresh token (60 kun) bilan yangilash. */
  refresh(): Observable<AuthTokens> {
    if (this.refreshInFlight) {
      return this.refreshInFlight;
    }

    const accessToken = this.tokens.accessToken();
    const refreshToken = this.tokens.refreshToken();

    this.refreshInFlight = this.http
      .post<AuthTokens>(`${this.authUrl}/refresh-token`, { accessToken, refreshToken })
      .pipe(
        tap((tokens) => this.tokens.setTokens(tokens)),
        finalize(() => (this.refreshInFlight = null)),
        shareReplay(1),
      );

    return this.refreshInFlight;
  }

  loadCurrentUser(): Observable<CurrentUser> {
    return this.http
      .get<CurrentUser>(`${this.usersUrl}/me`)
      .pipe(tap((user) => this.currentUser.set(user)));
  }

  logout(): void {
    this.tokens.clear();
    this.currentUser.set(null);
    void this.router.navigateByUrl('/');
  }

  /** JWT payload'ini (claim'lar) ochadi. Imzo tekshirilmaydi — faqat claim'larni o'qish uchun. */
  private decodeClaims(token: string | null): Record<string, unknown> | null {
    const payload = token?.split('.')[1];
    if (!payload) return null;
    try {
      const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
      const json = decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
          .join(''),
      );
      return JSON.parse(json) as Record<string, unknown>;
    } catch {
      return null;
    }
  }
}
