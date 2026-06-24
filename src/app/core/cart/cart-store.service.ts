import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { CartApiService } from '@core/api/cart-api.service';
import { Cart, CartItem } from '@core/api/models/cart.models';

/** Do'kon bo'yicha guruhlangan savat qatorlari (UI uchun). */
export interface CartStoreGroup {
  storeId: string;
  storeName: string;
  items: CartItem[];
}

/**
 * Global savat holati — header badge va savat sahifasi shu yagona signaldan o'qiydi.
 * Mutatsiyalardan keyin to'liq qayta yuklaydi (manba haqiqati — backend).
 */
@Injectable({ providedIn: 'root' })
export class CartStore {
  private readonly cartApi = inject(CartApiService);

  private readonly _cart = signal<Cart | null>(null);
  private readonly _loading = signal(false);
  private readonly _loaded = signal(false);
  /** Hozir o'zgartirilayotgan variantlar (qator spinnerlari uchun). */
  private readonly _pending = signal<ReadonlySet<string>>(new Set());

  readonly cart = this._cart.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly loaded = this._loaded.asReadonly();

  /** Header badge — savatdagi mahsulotlarning umumiy soni. */
  readonly count = computed(() => this._cart()?.totalQuantity ?? 0);
  readonly subtotal = computed(() => this._cart()?.subtotal ?? 0);
  readonly isEmpty = computed(() => (this._cart()?.items.length ?? 0) === 0);
  readonly hasUnavailableItems = computed(() => this._cart()?.hasUnavailableItems ?? false);

  /** Qatorlar do'kon bo'yicha guruhlangan (dizayn: do'kon kartochkalari). */
  readonly groups = computed<CartStoreGroup[]>(() => {
    const items = this._cart()?.items ?? [];
    const byStore = new Map<string, CartStoreGroup>();
    for (const item of items) {
      const group = byStore.get(item.storeId);
      if (group) {
        group.items.push(item);
      } else {
        byStore.set(item.storeId, { storeId: item.storeId, storeName: item.storeName, items: [item] });
      }
    }
    return [...byStore.values()];
  });

  isPending(variantId: string): boolean {
    return this._pending().has(variantId);
  }

  /** Savatni serverdan yuklaydi (login bo'lganda, sahifa ochilganda). */
  load(): void {
    this._loading.set(true);
    this.cartApi.getCart().subscribe({
      next: (cart) => {
        this._cart.set(cart);
        this._loading.set(false);
        this._loaded.set(true);
      },
      error: () => {
        this._cart.set(null);
        this._loading.set(false);
        this._loaded.set(true);
      },
    });
  }

  /** Savatga variant qo'shadi (kartochka/mahsulot sahifasi), so'ng qayta yuklaydi. */
  add(variantId: string, quantity = 1): void {
    this.mutate(variantId, this.cartApi.addItem(variantId, quantity));
  }

  /** Miqdorni o'rnatadi; 0 yoki undan past bo'lsa qatorni o'chiradi. */
  setQuantity(variantId: string, quantity: number): void {
    if (quantity < 1) {
      this.remove(variantId);
      return;
    }
    this.mutate(variantId, this.cartApi.updateQuantity(variantId, quantity));
  }

  remove(variantId: string): void {
    this.mutate(variantId, this.cartApi.removeItem(variantId));
  }

  clear(): void {
    this._loading.set(true);
    this.cartApi.clear().subscribe({
      next: () => this.reload(),
      error: () => this._loading.set(false),
    });
  }

  /** Logout — holatni tozalaydi. */
  reset(): void {
    this._cart.set(null);
    this._loaded.set(false);
    this._pending.set(new Set());
  }

  private mutate(variantId: string, request: Observable<void>): void {
    this.addPending(variantId);
    request.subscribe({
      next: () => this.reload(variantId),
      error: () => this.removePending(variantId),
    });
  }

  private reload(clearPending?: string): void {
    this.cartApi.getCart().subscribe({
      next: (cart) => {
        this._cart.set(cart);
        this._loading.set(false);
        if (clearPending) this.removePending(clearPending);
      },
      error: () => {
        this._loading.set(false);
        if (clearPending) this.removePending(clearPending);
      },
    });
  }

  private addPending(variantId: string): void {
    this._pending.update((set) => new Set(set).add(variantId));
  }

  private removePending(variantId: string): void {
    this._pending.update((set) => {
      const next = new Set(set);
      next.delete(variantId);
      return next;
    });
  }
}
