import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { AuthService } from '@core/auth/auth.service';
import { SellerStatusService } from '@core/seller/seller-status.service';
import { OrdersApiService } from '@core/api/orders-api.service';
import { ReviewsApiService } from '@core/api/reviews-api.service';
import { CustomersApiService } from '@core/api/customers-api.service';
import { OrderItemStatus, OrderStatus, OrderSummary, PaymentStatus } from '@core/api/models/order.models';
import { MyReview } from '@core/api/models/review.models';
import { Customer } from '@core/api/models/customer.models';

import { UiField } from '@shared/ui/form/field';
import { UiButton } from '@shared/ui/button/button';
import { UiIcon } from '@shared/ui/icon/icon';
import { PricePipe } from '@shared/pipes/price.pipe';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { I18nService } from '@core/i18n/i18n.service';

type AccountTab = 'orders' | 'reviews' | 'profile';
type OrderFilter = 'all' | 'unpaid' | 'active' | 'delivered';

interface OrderBadge {
  labelKey: string;
  chipClass: string;
  dotClass: string;
}

/**
 * Mijoz kabineti `/account` — yuqorida tab'lar: Buyurtmalarim, Sharhlarim, Ma'lumotlarim.
 * Dizayn: design_handoff_mijoz_kabineti/customer-cabinet.jsx.
 */
@Component({
  selector: 'app-account',
  imports: [ReactiveFormsModule, RouterLink, UiField, UiButton, UiIcon, PricePipe, TranslatePipe],
  templateUrl: './account.html',
})
export class Account {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthService);
  protected readonly sellerStatus = inject(SellerStatusService);
  private readonly i18n = inject(I18nService);
  private readonly ordersApi = inject(OrdersApiService);
  private readonly reviewsApi = inject(ReviewsApiService);
  private readonly customersApi = inject(CustomersApiService);

  /** URL `?tab=` deep-link. */
  readonly tab = input<string>();

  protected readonly activeTab = signal<AccountTab>('orders');
  protected readonly orderFilter = signal<OrderFilter>('all');

  protected readonly orders = signal<OrderSummary[]>([]);
  protected readonly ordersLoading = signal(true);
  protected readonly reviews = signal<MyReview[]>([]);
  protected readonly reviewsLoading = signal(true);

  private customerId: string | null = null;
  protected readonly profileLoaded = signal(false);
  protected readonly savingProfile = signal(false);
  protected readonly profileSaved = signal(false);
  protected readonly profileError = signal<string | null>(null);

  protected readonly cancellingId = signal<string | null>(null);

  protected readonly profileForm = this.fb.nonNullable.group({
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    middleName: [''],
  });

  /** Yuklangan profil ismi (firstName + lastName) — avatar/sarlavhaning asosiy manbasi. */
  private readonly profileName = signal('');

  /** Ko'rsatiladigan to'liq ism: avval profil, so'ng JWT/sotuvchi ismi, aks holda "Foydalanuvchi". */
  protected readonly fullName = computed(
    () => this.profileName() || this.sellerStatus.displayName() || this.i18n.t('common.user'),
  );
  /** Avatar harfi — ismning birinchi harfi (bo'sh bo'lsa "?"). */
  protected readonly initial = computed(() => {
    const name = this.fullName().trim();
    return name ? name[0].toUpperCase() : '?';
  });

  protected readonly orderCount = computed(() => this.orders().length);
  protected readonly reviewCount = computed(() => this.reviews().length);

  protected readonly filteredOrders = computed(() => {
    const filter = this.orderFilter();
    return this.orders().filter((order) => this.matchesFilter(order, filter));
  });

  protected readonly stars = [1, 2, 3, 4, 5];

  constructor() {
    effect(() => {
      const t = this.tab();
      if (t === 'orders' || t === 'reviews' || t === 'profile') this.activeTab.set(t);
    });

    this.sellerStatus.load();
    this.loadOrders();
    this.loadReviews();
    this.loadProfile();
  }

  protected selectTab(tab: AccountTab): void {
    this.activeTab.set(tab);
    void this.router.navigate([], { queryParams: { tab }, queryParamsHandling: 'merge' });
  }

  protected selectFilter(filter: OrderFilter): void {
    this.orderFilter.set(filter);
  }

  protected logout(): void {
    this.auth.logout();
  }

  // ── Buyurtmalar ──
  private loadOrders(): void {
    this.ordersLoading.set(true);
    this.ordersApi.getMyOrders().subscribe({
      next: (result) => {
        this.orders.set(result.data);
        this.ordersLoading.set(false);
      },
      error: () => {
        this.orders.set([]);
        this.ordersLoading.set(false);
      },
    });
  }

  protected cancelOrder(order: OrderSummary): void {
    this.cancellingId.set(order.id);
    this.ordersApi.cancel(order.id).subscribe({
      next: () => {
        this.cancellingId.set(null);
        this.loadOrders();
      },
      error: () => this.cancellingId.set(null),
    });
  }

  protected canCancel(order: OrderSummary): boolean {
    return order.status === OrderStatus.Pending || order.status === OrderStatus.Confirmed;
  }

  /** Yetkazib berish jarayoni — elementlar (OrderItemStatus) holatidan agregat, to'lovdan alohida. */
  protected statusBadge(order: OrderSummary): OrderBadge {
    switch (order.itemStatus) {
      case OrderItemStatus.Cancelled:
        return { labelKey: 'order.itemStatus.cancelled', chipClass: 'bg-terracotta/10 text-terracotta', dotClass: 'bg-terracotta' };
      case OrderItemStatus.Processing:
        return { labelKey: 'order.itemStatus.processing', chipClass: 'bg-amber/20 text-neutral-900', dotClass: 'bg-amber' };
      case OrderItemStatus.Shipped:
        return { labelKey: 'order.itemStatus.shipped', chipClass: 'bg-sage/30 text-neutral-900', dotClass: 'bg-sage' };
      case OrderItemStatus.Delivered:
        return { labelKey: 'order.itemStatus.delivered', chipClass: 'bg-primary-100 text-primary-700', dotClass: 'bg-primary-500' };
      default:
        return { labelKey: 'order.itemStatus.pending', chipClass: 'bg-neutral-100 text-neutral-700', dotClass: 'bg-neutral-500' };
    }
  }

  /** To'lov holati — buyurtma holatidan alohida (masalan naqd: yetkazilgunча to'lanmagan). */
  protected paymentBadge(order: OrderSummary): OrderBadge {
    switch (order.paymentStatus) {
      case PaymentStatus.Paid:
        return { labelKey: 'order.paid', chipClass: 'bg-primary-50 text-primary-700', dotClass: 'bg-primary-500' };
      case PaymentStatus.Failed:
        return { labelKey: 'payment.status.failed', chipClass: 'bg-terracotta/10 text-terracotta', dotClass: 'bg-terracotta' };
      case PaymentStatus.Refunded:
        return { labelKey: 'payment.status.refunded', chipClass: 'bg-neutral-100 text-neutral-600', dotClass: 'bg-neutral-400' };
      default:
        return { labelKey: 'order.unpaid', chipClass: 'bg-neutral-100 text-neutral-600', dotClass: 'bg-neutral-400' };
    }
  }

  protected formatDate(iso: string): string {
    const d = new Date(iso);
    const time = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    return `${d.getDate()}-${this.i18n.month(d.getMonth())}, ${time}`;
  }

  private matchesFilter(order: OrderSummary, filter: OrderFilter): boolean {
    switch (filter) {
      case 'unpaid':
        return order.paymentStatus === PaymentStatus.Pending && order.itemStatus !== OrderItemStatus.Cancelled;
      case 'active':
        return order.itemStatus !== OrderItemStatus.Delivered && order.itemStatus !== OrderItemStatus.Cancelled;
      case 'delivered':
        return order.itemStatus === OrderItemStatus.Delivered;
      default:
        return true;
    }
  }

  // ── Sharhlar ──
  private loadReviews(): void {
    this.reviewsLoading.set(true);
    this.reviewsApi.getMyReviews().subscribe({
      next: (result) => {
        this.reviews.set(result.data);
        this.reviewsLoading.set(false);
      },
      error: () => {
        this.reviews.set([]);
        this.reviewsLoading.set(false);
      },
    });
  }

  protected formatReviewDate(iso: string): string {
    const d = new Date(iso);
    return `${d.getDate()}-${this.i18n.month(d.getMonth())}`;
  }

  // ── Profil ──
  private loadProfile(): void {
    const userId = this.auth.currentUser()?.id;
    if (!userId) return;

    this.customersApi.getIdByUserId(userId).subscribe({
      next: (id) => {
        this.customerId = id;
        this.customersApi.getById(id).subscribe({
          next: (customer) => this.fillProfile(customer),
          error: () => this.profileLoaded.set(true),
        });
      },
      error: () => {
        // Mijoz profili hali yo'q — ismni JWT'dagi fullName'dan oldindan to'ldiramiz.
        this.prefillFromFullName();
        this.profileLoaded.set(true);
      },
    });
  }

  private fillProfile(customer: Customer): void {
    this.profileForm.patchValue({
      firstName: customer.firstName,
      lastName: customer.lastName,
      middleName: customer.middleName ?? '',
    });
    this.profileName.set(`${customer.firstName} ${customer.lastName}`.trim());
    this.profileLoaded.set(true);
  }

  private prefillFromFullName(): void {
    const parts = this.fullName().split(/\s+/);
    this.profileForm.patchValue({
      firstName: parts[0] ?? '',
      lastName: parts.slice(1).join(' '),
    });
  }

  protected saveProfile(): void {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }
    if (!this.customerId) {
      this.profileError.set(this.i18n.t('account.profile.noProfile'));
      return;
    }

    this.savingProfile.set(true);
    this.profileError.set(null);
    this.profileSaved.set(false);

    const value = this.profileForm.getRawValue();
    this.customersApi
      .update(this.customerId, {
        firstName: value.firstName,
        lastName: value.lastName,
        middleName: value.middleName || null,
      })
      .subscribe({
        next: () => {
          this.savingProfile.set(false);
          this.profileSaved.set(true);
          // Avatar/sarlavha darhol yangi ismni ko'rsatsin.
          this.profileName.set(`${value.firstName} ${value.lastName}`.trim());
        },
        error: (error: HttpErrorResponse) => {
          this.savingProfile.set(false);
          this.profileError.set(error.error?.detail ?? this.i18n.t('account.profile.saveError'));
        },
      });
  }
}
