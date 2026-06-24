import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable, of, switchMap } from 'rxjs';

import { AuthService } from '@core/auth/auth.service';
import { CartStore } from '@core/cart/cart-store.service';
import { CustomersApiService } from '@core/api/customers-api.service';
import { AddressesApiService } from '@core/api/addresses-api.service';
import { OrdersApiService } from '@core/api/orders-api.service';
import { Address, SaveAddressRequest } from '@core/api/models/address.models';
import { PaymentMethod } from '@core/api/models/order.models';
import { I18nService } from '@core/i18n/i18n.service';

import { UiField } from '@shared/ui/form/field';
import { PricePipe } from '@shared/pipes/price.pipe';
import { TranslatePipe } from '@shared/pipes/translate.pipe';

import { AddressPicker } from './address-picker/address-picker';

interface PaymentOption {
  value: PaymentMethod;
  labelKey: string;
  noteKey: string;
}

/**
 * Checkout `/checkout` — mijoz ma'lumotlari + yetkazib berish manzili (xarita/qo'lda)
 * + to'lov usuli, so'ng buyurtmani rasmiylashtirish.
 */
@Component({
  selector: 'app-checkout-page',
  imports: [ReactiveFormsModule, UiField, PricePipe, TranslatePipe, AddressPicker],
  templateUrl: './checkout-page.html',
})
export class CheckoutPage {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);
  protected readonly cart = inject(CartStore);
  private readonly customersApi = inject(CustomersApiService);
  private readonly addressesApi = inject(AddressesApiService);
  private readonly ordersApi = inject(OrdersApiService);

  protected readonly loading = signal(true);
  protected readonly submitting = signal(false);
  protected readonly savingAddress = signal(false);
  protected readonly error = signal<string | null>(null);

  private customerId: string | null = null;
  protected readonly savedAddresses = signal<Address[]>([]);
  protected readonly selectedAddressId = signal<string | null>(null);
  protected readonly showPicker = signal(false);
  protected readonly paymentMethod = signal<PaymentMethod>(PaymentMethod.Cash);

  protected readonly paymentOptions: readonly PaymentOption[] = [
    { value: PaymentMethod.Payme, labelKey: 'checkout.pay.payme', noteKey: 'checkout.pay.online' },
    { value: PaymentMethod.Click, labelKey: 'checkout.pay.click', noteKey: 'checkout.pay.online' },
    { value: PaymentMethod.Cash, labelKey: 'checkout.pay.cash', noteKey: 'checkout.pay.cashNote' },
  ];

  protected readonly form = this.fb.nonNullable.group({
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    customerNote: [''],
  });

  protected readonly itemCount = this.cart.count;

  constructor() {
    this.cart.load();
    this.loadProfileAndAddresses();
  }

  private loadProfileAndAddresses(): void {
    const userId = this.auth.currentUser()?.id;
    if (!userId) {
      this.loading.set(false);
      this.showPicker.set(true);
      return;
    }

    this.customersApi.getIdByUserId(userId).subscribe({
      next: (id) => {
        this.customerId = id;
        this.customersApi.getById(id).subscribe((customer) => {
          this.form.patchValue({ firstName: customer.firstName, lastName: customer.lastName });
        });
        this.addressesApi.getMyAddresses().subscribe((addresses) => {
          this.applyAddresses(addresses);
          this.loading.set(false);
        });
      },
      error: () => {
        const parts = (this.auth.currentUser()?.fullName ?? '').split(/\s+/);
        this.form.patchValue({ firstName: parts[0] ?? '', lastName: parts.slice(1).join(' ') });
        this.showPicker.set(true);
        this.loading.set(false);
      },
    });
  }

  private applyAddresses(addresses: Address[]): void {
    this.savedAddresses.set(addresses);
    if (addresses.length > 0) {
      const preferred = addresses.find((a) => a.isDefault) ?? addresses[0];
      this.selectedAddressId.set(preferred.id);
      this.showPicker.set(false);
    } else {
      this.showPicker.set(true);
    }
  }

  // ── Manzil ──
  protected selectAddress(id: string): void {
    this.selectedAddressId.set(id);
    this.showPicker.set(false);
  }

  protected openPicker(): void {
    this.showPicker.set(true);
  }

  protected closePicker(): void {
    if (this.savedAddresses().length > 0) this.showPicker.set(false);
  }

  /** AddressPicker `save` — customer profilini ta'minlab, manzilni yaratadi. */
  protected onAddressSaved(request: SaveAddressRequest): void {
    if (this.form.controls.firstName.invalid || this.form.controls.lastName.invalid) {
      this.form.markAllAsTouched();
      this.error.set(this.i18n.t('checkout.error.contact'));
      return;
    }
    this.error.set(null);
    this.savingAddress.set(true);

    this.ensureCustomer()
      .pipe(switchMap(() => this.addressesApi.create(request)))
      .subscribe({
        next: (newId) => {
          this.addressesApi.getMyAddresses().subscribe((addresses) => {
            this.savedAddresses.set(addresses);
            this.selectedAddressId.set(newId);
            this.showPicker.set(false);
            this.savingAddress.set(false);
          });
        },
        error: (err: HttpErrorResponse) => {
          this.savingAddress.set(false);
          this.error.set(err.error?.detail ?? this.i18n.t('checkout.error.addressSave'));
        },
      });
  }

  // ── To'lov ──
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
    const addressId = this.selectedAddressId();
    if (!addressId) {
      this.error.set(this.i18n.t('checkout.error.address'));
      return;
    }

    this.submitting.set(true);
    this.ensureCustomer()
      .pipe(
        switchMap(() =>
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

  protected formatAddress(a: Address): string {
    return a.fullAddress;
  }

  protected goToCart(): void {
    void this.router.navigate(['/cart']);
  }
}
