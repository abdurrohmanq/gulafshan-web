import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, map, switchMap, tap } from 'rxjs';
import { environment } from '@env/environment';
import {
  AuthTokens,
  CurrentUser,
  LoginRequest,
  RegisterRequest,
  UserRole,
} from './auth.models';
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
  readonly isAdmin = computed(
    () => this.currentUser()?.roles.includes(UserRole.Admin) ?? false,
  );

  login(request: LoginRequest): Observable<AuthTokens> {
    return this.http.post<AuthTokens>(`${this.authUrl}/login`, request).pipe(
      tap((tokens) => this.tokens.setTokens(tokens)),
      switchMap((tokens) => this.loadCurrentUser().pipe(map(() => tokens))),
    );
  }

  register(request: RegisterRequest): Observable<void> {
    return this.http.post<void>(`${this.authUrl}/register`, request);
  }

  refresh(): Observable<AuthTokens> {
    const refreshToken = this.tokens.refreshToken();
    return this.http
      .post<AuthTokens>(`${this.authUrl}/refresh-token`, { refreshToken })
      .pipe(tap((tokens) => this.tokens.setTokens(tokens)));
  }

  loadCurrentUser(): Observable<CurrentUser> {
    return this.http
      .get<CurrentUser>(`${this.usersUrl}/me`)
      .pipe(tap((user) => this.currentUser.set(user)));
  }

  logout(): void {
    this.tokens.clear();
    this.currentUser.set(null);
    void this.router.navigateByUrl('/auth/login');
  }
}
