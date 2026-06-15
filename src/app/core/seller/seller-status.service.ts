import { Injectable, computed, inject, signal } from '@angular/core';
import { switchMap } from 'rxjs';
import { SellersApiService } from '@core/api/sellers-api.service';
import { StoresApiService } from '@core/api/stores-api.service';
import { MySellerStatus, SellerStatus } from '@core/api/models/seller.models';
import { AuthService } from '@core/auth/auth.service';

/** Account tugmasining holatga bog'liq ko'rinishi. */
export interface SellerAction {
  /** loading: hali aniqlanmadi — UI hech narsa ko'rsatmaydi. */
  kind: 'loading' | 'become' | 'pending' | 'rejected' | 'panel' | 'suspended';
  /** Tarjima kaliti — shablonda `| translate` bilan ko'rsatiladi. */
  labelKey: string;
  /** routerLink (bo'lsa bosiladi). */
  link: string | null;
  /** bosib bo'lmaydi (pending/suspended). */
  disabled: boolean;
  /** rad etilgan bo'lsa — sabab. */
  reason: string | null;
}

/**
 * Joriy foydalanuvchining sotuvchi arizasi holatini saqlaydi va account tugmasi
 * uchun holatga bog'liq amalni (`action`) beradi. Manba: `GET /sellers/me`.
 */
@Injectable({ providedIn: 'root' })
export class SellerStatusService {
  private readonly api = inject(SellersApiService);
  private readonly stores = inject(StoresApiService);
  private readonly auth = inject(AuthService);

  /** undefined = yuklanmagan, null = ariza yo'q, obyekt = ariza bor. */
  private readonly _status = signal<MySellerStatus | null | undefined>(undefined);
  readonly status = this._status.asReadonly();

  /** Joriy do'kon logo URL'i. `null` = logo yo'q. */
  private readonly _logoUrl = signal<string | null>(null);
  readonly logoUrl = this._logoUrl.asReadonly();

  /**
   * Header/account'da ko'rsatiladigan ism: avval sotuvchi profili (`/sellers/me`),
   * so'ng Identity profili (`/users/me`). Telefon orqali ro'yxatdan o'tgan sotuvchining
   * ismi Seller entity'sida — Identity'da bo'sh bo'lishi mumkin. Topilmasa bo'sh string.
   */
  readonly displayName = computed(
    () => this._status()?.fullName?.trim() || this.auth.currentUser()?.fullName?.trim() || '',
  );

  private loaded = false;
  private syncing = false;

  readonly action = computed<SellerAction>(() => {
    const status = this._status();
    if (status === undefined) return this.make('loading', '', null, true);
    if (status === null) return this.make('become', 'seller.action.become', '/become-seller', false);

    switch (status.status) {
      case SellerStatus.Active:
        return this.make('panel', 'seller.action.panel', '/seller', false);
      case SellerStatus.Pending:
        return this.make('pending', 'seller.action.pending', null, true);
      case SellerStatus.Rejected:
        return this.make('rejected', 'seller.action.rejected', '/become-seller', false, status.rejectionReason);
      case SellerStatus.Suspended:
        return this.make('suspended', 'seller.action.suspended', null, true);
      default:
        return this.make('become', 'seller.action.become', '/become-seller', false);
    }
  });

  /** Autentifikatsiya bo'lsa holatni yuklaydi (bir marta; `force` bilan qayta). */
  load(force = false): void {
    if (!this.auth.isAuthenticated()) {
      this.reset();
      return;
    }
    if (this.loaded && !force) return;
    this.loaded = true;
    this.api.getMyStatus().subscribe({
      next: (status) => {
        this._status.set(status);
        // Admin tasdiqlagan, lekin joriy access token'da do'kon claim'lari yo'q — jim refresh
        // bilan yangi token (Seller roli + sellerId/storeId claim'lari) olamiz; qayta login shart emas.
        // DIQQAT: `isSeller()` `/users/me`'dan keladi va token yangilanmasa ham `true` bo'ladi —
        // shuning uchun token claim'larini tekshiramiz, rolni emas.
        if (status.status === SellerStatus.Active && !this.auth.tokenHasSellerClaims() && !this.syncing) {
          this.syncSellerToken();
        }
        if (status.status === SellerStatus.Active) {
          this.stores.getById(status.storeId).subscribe({
            next: (store) => this._logoUrl.set(store.logoThumbnailUrl ?? store.logoUrl),
            error: () => {},
          });
        }
      },
      error: () => this._status.set(null),
    });
  }

  /** Settings sahifasidan: logo o'zgargandan keyin chaqiriladi. */
  setLogoUrl(url: string | null): void {
    this._logoUrl.set(url);
  }

  reset(): void {
    this.loaded = false;
    this.syncing = false;
    this._status.set(undefined);
    this._logoUrl.set(null);
  }

  /** Active sotuvchi uchun tokenni jim yangilab, rol+claim'larni sinxronlaydi. */
  private syncSellerToken(): void {
    this.syncing = true;
    this.auth.refresh().pipe(switchMap(() => this.auth.loadCurrentUser())).subscribe({
      next: () => (this.syncing = false),
      error: () => (this.syncing = false),
    });
  }

  private make(
    kind: SellerAction['kind'],
    labelKey: string,
    link: string | null,
    disabled: boolean,
    reason: string | null = null,
  ): SellerAction {
    return { kind, labelKey, link, disabled, reason };
  }
}
