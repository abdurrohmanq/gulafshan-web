import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { catchError, forkJoin, map, of } from 'rxjs';
import { AuthService } from '@core/auth/auth.service';
import { WishlistApiService } from '@core/api/wishlist-api.service';

const STORAGE_KEY = 'gulafshan_wishlist';

/**
 * Global sevimlilar holati — yurakcha holati (butun ilova) va header badge shu signaldan o'qiydi.
 * Login qilmagan foydalanuvchi uchun localStorage'da saqlanadi; login qilganda server'ga ko'chiriladi.
 * Backend wishlist UserId bilan bog'langan (Customer emas), shuning uchun har qanday tizimga kirgan
 * foydalanuvchi ishlata oladi. Shell auth o'zgarganda `load()`/`reset()` chaqiradi.
 */
@Injectable({ providedIn: 'root' })
export class WishlistStore {
  private readonly api = inject(WishlistApiService);
  private readonly auth = inject(AuthService);

  private readonly _ids = signal<ReadonlySet<string>>(new Set());

  /** Sevimli mahsulot Id'lari to'plami. */
  readonly ids = this._ids.asReadonly();

  /** Header badge — sevimlilar soni. */
  readonly count = computed(() => this._ids().size);

  /** Mahsulot sevimlilardami. */
  has(productId: string): boolean {
    return this._ids().has(productId);
  }

  /**
   * Holatni yuklaydi. Login bo'lsa — avval localStorage'dagilarni server'ga qo'shib, keyin server'dan;
   * aks holda localStorage'dan.
   */
  load(): void {
    if (this.auth.isAuthenticated()) {
      this.mergeLocalThenLoadServer();
    } else {
      this._ids.set(new Set(this.readLocal()));
    }
  }

  /** Logout — anonim (localStorage) sevimlilarga qaytadi. */
  reset(): void {
    this._ids.set(new Set(this.readLocal()));
  }

  /**
   * Yurakchani almashtiradi (optimistik). Login bo'lsa — serverga; aks holda localStorage'ga.
   * Endi login talab qilinmaydi — anonim foydalanuvchi ham sevimli qo'sha oladi.
   */
  toggle(productId: string): void {
    const wasFaved = this._ids().has(productId);
    this.setFaved(productId, !wasFaved);

    if (this.auth.isAuthenticated()) {
      const request = wasFaved ? this.api.remove(productId) : this.api.add(productId);
      request.subscribe({ error: () => this.setFaved(productId, wasFaved) });
    } else {
      this.writeLocal([...this._ids()]);
    }
  }

  private mergeLocalThenLoadServer(): void {
    const local = this.readLocal();
    if (local.length === 0) {
      this.loadServer();
      return;
    }

    // Local'ni darhol ko'rsatamiz — merge tugaguncha yurakchalar yo'qolmasin.
    this._ids.set(new Set(local));

    // Har bir local id'ni serverga qo'shamiz. 409 (allaqachon bor) ham muvaffaqiyat hisoblanadi.
    forkJoin(
      local.map((id) =>
        this.api.add(id).pipe(
          map(() => true),
          catchError((error: HttpErrorResponse) => of(error.status === 409)),
        ),
      ),
    ).subscribe({
      next: () => this.reconcile(local),
      error: () => this.reconcile(local),
    });
  }

  /**
   * Server holatini o'qib, local bilan solishtiradi. UI = server ∪ (serverga tushmagan local).
   * Faqat serverga muvaffaqiyatli tushgan id'lar local'dan o'chiriladi — qolgani keyingi
   * urinish uchun saqlanadi (ma'lumot hech qachon yo'qolmaydi).
   */
  private reconcile(local: string[]): void {
    this.api.getIds().subscribe({
      next: (serverIds) => {
        const server = new Set(serverIds);
        const leftover = local.filter((id) => !server.has(id));
        this._ids.set(new Set([...serverIds, ...leftover]));
        if (leftover.length > 0) this.writeLocal(leftover);
        else this.clearLocal();
      },
      // Server o'qib bo'lmasa — local buzilmaydi, birlashma ko'rsatiladi.
      error: () => this._ids.set(new Set(local)),
    });
  }

  private loadServer(): void {
    this.api.getIds().subscribe({
      next: (ids) => this._ids.set(new Set(ids)),
      error: () => this._ids.set(new Set()),
    });
  }

  private setFaved(productId: string, faved: boolean): void {
    this._ids.update((set) => {
      const next = new Set(set);
      if (faved) next.add(productId);
      else next.delete(productId);
      return next;
    });
  }

  private readLocal(): string[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  }

  private writeLocal(ids: string[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    } catch {
      // localStorage mavjud emas (SSR) yoki to'la — jim o'tkazamiz.
    }
  }

  private clearLocal(): void {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // e'tiborsiz
    }
  }
}
