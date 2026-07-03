import { Component, ElementRef, effect, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged, of, switchMap } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { forkJoin } from 'rxjs';

import { OrdersApiService } from '@core/api/orders-api.service';
import { ProductsApiService } from '@core/api/products-api.service';
import { SellersApiService } from '@core/api/sellers-api.service';
import { CustomersApiService } from '@core/api/customers-api.service';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { AdminIcon, AdminIconName } from '../admin-icon';

const MIN_QUERY_LENGTH = 2;
const RESULTS_PER_CATEGORY = 5;

interface ResultItem {
  id: string;
  icon: AdminIconName;
  title: string;
  subtitle: string;
  action: () => void;
}

interface ResultGroup {
  labelKey: string;
  items: ResultItem[];
}

/**
 * Global qidiruv (command palette) — admin topbar. Buyurtma/sotuvchi/xaridor/mahsulot
 * bo'yicha parallel qidiradi (mavjud admin list endpointlaridan, kichik pageSize bilan).
 * Ochish: topbar tugmasi yoki Ctrl/Cmd+K. Yopish: Escape yoki tashqariga bosish.
 */
@Component({
  selector: 'admin-global-search',
  imports: [AdminIcon, TranslatePipe],
  templateUrl: './global-search.html',
})
export class AdminGlobalSearch {
  private readonly router = inject(Router);
  private readonly ordersApi = inject(OrdersApiService);
  private readonly productsApi = inject(ProductsApiService);
  private readonly sellersApi = inject(SellersApiService);
  private readonly customersApi = inject(CustomersApiService);

  private readonly input = viewChild<ElementRef<HTMLInputElement>>('searchInput');

  protected readonly open = signal(false);
  protected readonly queryText = signal('');
  protected readonly loading = signal(false);
  protected readonly groups = signal<ResultGroup[]>([]);

  private readonly queryInput$ = new Subject<string>();

  constructor() {
    this.queryInput$
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        switchMap(text => {
          const term = text.trim();
          if (term.length < MIN_QUERY_LENGTH) return of(null);
          this.loading.set(true);
          return this.searchAll(term);
        }),
        takeUntilDestroyed(),
      )
      .subscribe(groups => {
        this.loading.set(false);
        if (groups) this.groups.set(groups);
        else this.groups.set([]);
      });

    // Palette ochilganda inputga fokus.
    effect(() => {
      if (this.open()) {
        const el = this.input()?.nativeElement;
        if (el) setTimeout(() => el.focus());
      }
    });
  }

  protected toggle(): void {
    this.open() ? this.close() : this.openPalette();
  }

  protected openPalette(): void {
    this.open.set(true);
  }

  protected close(): void {
    this.open.set(false);
    this.queryText.set('');
    this.groups.set([]);
  }

  protected onInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.queryText.set(value);
    this.queryInput$.next(value);
  }

  protected onGlobalKeydown(event: KeyboardEvent): void {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      this.toggle();
      return;
    }
    if (event.key === 'Escape' && this.open()) {
      this.close();
    }
  }

  protected select(item: ResultItem): void {
    item.action();
    this.close();
  }

  private searchAll(term: string) {
    return forkJoin({
      orders: this.ordersApi.getAllOrders(null, term, 1, RESULTS_PER_CATEGORY).pipe(
        map(r => r.data), catchError(() => of([])),
      ),
      products: this.productsApi.listAll(term, 1, RESULTS_PER_CATEGORY).pipe(
        map(r => r.data), catchError(() => of([])),
      ),
      sellers: this.sellersApi.list(null, term, 1, RESULTS_PER_CATEGORY).pipe(
        map(r => r.data), catchError(() => of([])),
      ),
      customers: this.customersApi.getAllCustomers(term, 1, RESULTS_PER_CATEGORY).pipe(
        map(r => r.data), catchError(() => of([])),
      ),
    }).pipe(
      map(({ orders, products, sellers, customers }): ResultGroup[] => {
        const groups: ResultGroup[] = [];

        if (orders.length > 0) {
          groups.push({
            labelKey: 'adminSearch.category.orders',
            items: orders.map(o => ({
              id: o.id,
              icon: 'receipt' as const,
              title: o.orderNumber,
              subtitle: o.customerName,
              action: () => window.open(`/orders/${o.id}`, '_blank', 'noopener'),
            })),
          });
        }

        if (products.length > 0) {
          groups.push({
            labelKey: 'adminSearch.category.products',
            items: products.map(p => ({
              id: p.id,
              icon: 'box' as const,
              title: p.name,
              subtitle: p.storeName,
              action: () => void this.router.navigate(['/admin', 'products', p.id]),
            })),
          });
        }

        if (sellers.length > 0) {
          groups.push({
            labelKey: 'adminSearch.category.sellers',
            items: sellers.map(s => ({
              id: s.id,
              icon: 'usercheck' as const,
              title: `${s.firstName} ${s.lastName}`,
              subtitle: s.storeName,
              action: () => void this.router.navigate(['/admin', 'sellers']),
            })),
          });
        }

        if (customers.length > 0) {
          groups.push({
            labelKey: 'adminSearch.category.customers',
            items: customers.map(c => ({
              id: c.id,
              icon: 'users' as const,
              title: `${c.firstName} ${c.lastName}`,
              subtitle: '',
              action: () => void this.router.navigate(['/admin', 'customers']),
            })),
          });
        }

        return groups;
      }),
    );
  }
}
