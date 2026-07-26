import { Component, computed, effect, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, Subject } from 'rxjs';
import { catchError, debounceTime, distinctUntilChanged, switchMap } from 'rxjs/operators';
import { AuthDialogService } from '@core/auth/auth-dialog.service';
import { AuthService } from '@core/auth/auth.service';
import { CartStore } from '@core/cart/cart-store.service';
import { WishlistStore } from '@core/wishlist/wishlist-store.service';
import { ProductsApiService } from '@core/api/products-api.service';
import { ProductSummary } from '@core/api/models/product.models';
import { SellerStatusService } from '@core/seller/seller-status.service';
import { NotificationService } from '@core/notifications/notification.service';
import { UiIcon } from '@shared/ui/icon/icon';
import { UiLogo } from '@shared/ui/logo/logo';
import { UiLangSwitcher } from '@shared/ui/lang-switcher/lang-switcher';
import { UiNotificationBell } from '@shared/ui/notification-bell/notification-bell';
import { UiNotificationToast } from '@shared/ui/notification-toast/notification-toast';
import { ClickOutsideDirective } from '@shared/directives/click-outside.directive';
import { PricePipe } from '@shared/pipes/price.pipe';
import { TranslatePipe } from '@shared/pipes/translate.pipe';

/** Xaridor (customer) tomoni layout: sticky header + kontent + footer. */
@Component({
  selector: 'app-customer-shell',
  imports: [RouterOutlet, RouterLink, UiIcon, UiLogo, UiLangSwitcher, UiNotificationBell, UiNotificationToast, ClickOutsideDirective, PricePipe, TranslatePipe],
  templateUrl: './customer-shell.html',
})
export class CustomerShell {
  protected readonly auth = inject(AuthService);
  protected readonly authDialog = inject(AuthDialogService);
  protected readonly sellerStatus = inject(SellerStatusService);
  protected readonly cart = inject(CartStore);
  protected readonly wishlist = inject(WishlistStore);
  private readonly router = inject(Router);
  private readonly productsApi = inject(ProductsApiService);
  private readonly notifications = inject(NotificationService);

  // ─── Account dropdown ────────────────────────────────────────
  protected readonly menuOpen = signal(false);
  protected readonly displayName = this.sellerStatus.displayName;
  protected readonly initial = computed(() => (this.displayName() || 'G')[0].toUpperCase());

  // ─── Header qidiruv ──────────────────────────────────────────
  protected readonly searchQuery = signal('');
  protected readonly searchFocused = signal(false);
  protected readonly autocompleteResults = signal<ProductSummary[]>([]);
  protected readonly autocompleteCategories = signal<string[]>([]);
  protected readonly autocompleteLoading = signal(false);

  protected readonly showAutocomplete = computed(
    () => this.searchFocused() && this.searchQuery().trim().length >= 1,
  );

  private readonly searchInput$ = new Subject<string>();

  constructor() {
    effect(() => {
      if (this.auth.isAuthenticated()) {
        this.sellerStatus.load();
        this.cart.load();
        this.wishlist.load();
        void this.notifications.startConnection();
      } else {
        this.sellerStatus.reset();
        this.cart.reset();
        this.wishlist.reset();
        void this.notifications.stopConnection();
      }
    });

    // Debounced autocomplete — switchMap avvalgi so'rovni bekor qiladi
    this.searchInput$
      .pipe(
        debounceTime(280),
        distinctUntilChanged(),
        switchMap(q => {
          this.autocompleteLoading.set(true);
          return this.productsApi.search({ text: q, pageSize: 5 }).pipe(
            catchError(() => { this.autocompleteLoading.set(false); return EMPTY; }),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe(result => {
        this.autocompleteResults.set(result.items.data);
        const cats = new Map<string, string>();
        result.items.data.forEach(p => cats.set(p.categoryId, p.categoryName));
        this.autocompleteCategories.set([...cats.values()].slice(0, 3));
        this.autocompleteLoading.set(false);
      });
  }

  // ─── Qidiruv metodlari ───────────────────────────────────────
  protected onSearchInput(value: string): void {
    this.searchQuery.set(value);
    const q = value.trim();
    if (q) {
      this.searchInput$.next(q);
    } else {
      this.autocompleteResults.set([]);
      this.autocompleteCategories.set([]);
      this.autocompleteLoading.set(false);
    }
  }

  protected onSearchKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') this.submitSearch();
    if (event.key === 'Escape') this.searchFocused.set(false);
  }

  protected submitSearch(): void {
    const q = this.searchQuery().trim();
    this.searchFocused.set(false);
    void this.router.navigate(['/search'], q ? { queryParams: { q } } : {});
  }

  protected navigateToCategory(categoryName: string): void {
    this.searchFocused.set(false);
    this.searchQuery.set('');
    void this.router.navigate(['/search'], { queryParams: { q: categoryName } });
  }

  // ─── Account dropdown metodlari ─────────────────────────────
  protected toggleMenu(): void {
    this.menuOpen.update(open => !open);
  }

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }

  protected logout(): void {
    this.closeMenu();
    this.auth.logout();
  }
}
