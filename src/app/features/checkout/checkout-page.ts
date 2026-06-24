import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable, of, switchMap } from 'rxjs';

import { AuthService } from '@core/auth/auth.service';
import { CartStore } from '@core/cart/cart-store.service';
import { CustomersApiService } from '@core/api/customers-api.service';
import { OrdersApiService } from '@core/api/orders-api.service';
import { GeoApiService } from '@core/api/geo-api.service';
import { Address } from '@core/api/models/address.models';
import { City, Region } from '@core/api/models/geo.models';
import { PaymentMethod } from '@core/api/models/order.models';
import { I18nService } from '@core/i18n/i18n.service';

import { UiField } from '@shared/ui/form/field';
import { PricePipe } from '@shared/pipes/price.pipe';
import { TranslatePipe } from '@shared/pipes/translate.pipe';

interface PaymentOption {
  value: PaymentMethod;
  labelKey: string;
  noteKey: string;
}

/**
 * Checkout `/checkout` — mijoz ma'lumotlari + yetkazib berish manzili + to'lov usuli,
 * so'ng buyurtmani rasmiylashtirish. Savatdan keyingi qadam.
 */
@Component({
  selector: 'app-checkout-page',
  imports: [ReactiveFormsModule, UiField, PricePipe, TranslatePipe],
  templateUrl: './checkout-page.html',
})
export class CheckoutPage {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);
  protected readonly cart = inject(CartStore);
  private readonly customersApi = inject(CustomersApiService);
  private readonly ordersApi = inject(OrdersApiService);
  private readonly geoApi = inject(GeoApiService);

  protected readonly loading = signal(true);
  protected readonly submitting = signal(false);
  protected readonly error = signal<string | null>(null);

  private customerId: string | null = null;
  protected readonly savedAddresses = signal<Address[]>([]);
  protected readonly regions = signal<Region[]>([]);
  protected readonly cities = signal<City[]>([]);

  /** 'saved' — mavjud manzilni tanlash, 'new' — yangi manzil formasi. */
  protected readonly addressMode = signal<'saved' | 'new'>('new');
  protected readonly selectedAddressId = signal<string | null>(null);
  protected readonly paymentMethod = signal<PaymentMethod>(PaymentMethod.Cash);

  protected readonly paymentOptions: readonly PaymentOption[] = [
    { value: PaymentMethod.Payme, labelKey: 'checkout.pay.payme', noteKey: 'checkout.pay.online' },
    { value: PaymentMethod.Click, labelKey: 'checkout.pay.click', noteKey: 'checkout.pay.online' },
    { value: PaymentMethod.Cash, labelKey: 'checkout.pay.cash', noteKey: 'checkout.pay.cashNote' },
  ];

  protected readonly form = this.fb.nonNullable.group({
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    regionId: [''],
    cityId: [''],
    district: [''],
    street: [''],
    houseNumber: [''],
    referencePoint: [''],
    customerNote: [''],
  });

  protected readonly itemCount = this.cart.count;

  constructor() {
    this.cart.load();
    this.loadGeo();
    this.loadProfileAndAddresses();
  }

  // ── Boshlang'ich yuklash ──
  private loadGeo(): void {
    this.geoApi.getCountries().subscribe({
      next: (countries) => {
        const uz = countries.find((c) => c.code === 'UZ') ?? countries[0];
        if (uz) this.geoApi.getRegions(uz.id).subscribe((regions) => this.regions.set(regions));
      },
    });
  }

  private loadProfileAndAddresses(): void {
    const userId = this.auth.currentUser()?.id;
    if (!userId) {
      this.loading.set(false);
      return;
    }

    this.customersApi.getIdByUserId(userId).subscribe({
      next: (id) => {
        this.customerId = id;
        this.customersApi.getById(id).subscribe((customer) => {
          this.form.patchValue({ firstName: customer.firstName, lastName: customer.lastName });
        });
        this.customersApi.getMyAddresses().subscribe((addresses) => {
          this.savedAddresses.set(addresses);
          if (addresses.length > 0) {
            this.addressMode.set('saved');
            this.selectedAddressId.set(addresses[0].id);
          }
          this.loading.set(false);
        });
      },
      error: () => {
        // Profil hali yo'q — ism JWT fullName'dan oldindan to'ldiriladi.
        const parts = (this.auth.currentUser()?.fullName ?? '').split(/\s+/);
        this.form.patchValue({ firstName: parts[0] ?? '', lastName: parts.slice(1).join(' ') });
        this.loading.set(false);
      },
    });
  }

  // ── Geo cascade ──
  protected onRegionChange(regionId: string): void {
    this.form.patchValue({ regionId, cityId: '' });
    this.cities.set([]);
    if (regionId) this.geoApi.getCities(regionId).subscribe((cities) => this.cities.set(cities));
  }

  // ── Manzil rejimi ──
  protected useNewAddress(): void {
    this.addressMode.set('new');
    this.selectedAddressId.set(null);
  }

  protected selectSavedAddress(id: string): void {
    this.addressMode.set('saved');
    this.selectedAddressId.set(id);
  }

  protected selectPayment(method: PaymentMethod): void {
    this.paymentMethod.set(method);
  }

  // ── Buyurtmani rasmiylashtirish ──
  protected placeOrder(): void {
    this.error.set(null);

    if (this.form.controls.firstName.invalid || this.form.controls.lastName.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (!this.validateAddress()) return;

    this.submitting.set(true);
    this.ensureCustomer()
      .pipe(
        switchMap(() => this.ensureAddress()),
        switchMap((addressId) =>
          this.ordersApi.placeOrder({
            shippingAddressId: addressId,
            paymentMethod: this.paymentMethod(),
            customerNote: this.form.controls.customerNote.value || null,
          }),
        ),
      )
      .subscribe({
        next: (orderId) => {
          this.cart.load();
          void this.router.navigate(['/orders', orderId], { queryParams: { placed: 1 } });
        },
        error: (err: HttpErrorResponse) => {
          this.submitting.set(false);
          this.error.set(err.error?.detail ?? this.i18n.t('checkout.error'));
        },
      });
  }

  private validateAddress(): boolean {
    if (this.addressMode() === 'saved') {
      if (this.selectedAddressId()) return true;
      this.error.set(this.i18n.t('checkout.error.address'));
      return false;
    }
    const v = this.form.getRawValue();
    if (v.cityId && v.district.trim() && v.street.trim() && v.houseNumber.trim()) return true;
    this.error.set(this.i18n.t('checkout.error.address'));
    return false;
  }

  /** Customer profili bo'lmasa yaratadi, Id'ni qaytaradi. */
  private ensureCustomer(): Observable<string> {
    if (this.customerId) return of(this.customerId);
    const v = this.form.getRawValue();
    return this.customersApi.create(v.firstName, v.lastName).pipe(
      switchMap((id) => {
        this.customerId = id;
        return of(id);
      }),
    );
  }

  /** Tanlangan saqlangan manzil Id'sini yoki yangi yaratilgan manzil Id'sini qaytaradi. */
  private ensureAddress(): Observable<string> {
    const savedId = this.selectedAddressId();
    if (this.addressMode() === 'saved' && savedId) return of(savedId);

    const v = this.form.getRawValue();
    return this.customersApi.createAddress({
      cityId: v.cityId,
      district: v.district.trim(),
      street: v.street.trim(),
      houseNumber: v.houseNumber.trim(),
      referencePoint: v.referencePoint.trim() || null,
    });
  }

  protected formatAddress(a: Address): string {
    return `${a.cityName}, ${a.district}, ${a.street}, ${a.houseNumber}`;
  }

  protected goToCart(): void {
    void this.router.navigate(['/cart']);
  }
}
