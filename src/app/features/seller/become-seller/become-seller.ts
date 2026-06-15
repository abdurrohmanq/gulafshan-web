import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';

import { SellerStatusService } from '@core/seller/seller-status.service';
import { GeoApiService } from '@core/api/geo-api.service';
import { SellersApiService } from '@core/api/sellers-api.service';
import { StoresApiService } from '@core/api/stores-api.service';
import { City, Region } from '@core/api/models/geo.models';
import { CreateStoreRequest } from '@core/api/models/store-write.models';
import { SellerStatus } from '@core/api/models/seller.models';

import { UiStepper } from '@shared/ui/stepper/stepper';
import { UiField } from '@shared/ui/form/field';
import { UiButton } from '@shared/ui/button/button';
import { UiIcon } from '@shared/ui/icon/icon';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { I18nService } from '@core/i18n/i18n.service';
import { slugify } from '@shared/utils/slugify';

const STEP_KEYS = ['becomeSeller.steps.personal', 'becomeSeller.steps.store', 'becomeSeller.steps.confirm'];

/** Har qadamdagi majburiy maydonlar (Davom etish'dan oldin tekshiriladi). */
const STEP_FIELDS: readonly string[][] = [
  ['firstName', 'lastName', 'phone'],
  ['storeName', 'shortDescription', 'storePhone', 'regionId', 'cityId', 'district', 'street', 'houseNumber'],
  [],
];

/**
 * "Sotuvchi bo'lish" wizardi (Shaxsiy → Do'kon → Tasdiqlash). Do'kon yaratiladi,
 * so'ng sotuvchi profili (Pending — admin tasdig'ini kutadi). Dizayn: gulafshan-seller-design-prompt.md (1-qism).
 * Hujjat/bank qadami CreateSeller'da shart emas — keyin UpdateSeller orqali.
 */
@Component({
  selector: 'app-become-seller',
  imports: [ReactiveFormsModule, RouterLink, UiStepper, UiField, UiButton, UiIcon, TranslatePipe],
  templateUrl: './become-seller.html',
})
export class BecomeSeller {
  private readonly fb = inject(FormBuilder);
  private readonly sellerStatus = inject(SellerStatusService);
  private readonly geo = inject(GeoApiService);
  private readonly stores = inject(StoresApiService);
  private readonly sellers = inject(SellersApiService);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);

  protected readonly steps = computed(() => STEP_KEYS.map((key) => this.i18n.t(key)));
  protected readonly step = signal(0);
  protected readonly isLastStep = computed(() => this.step() === STEP_KEYS.length - 1);

  protected readonly submitting = signal(false);
  protected readonly succeeded = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly regions = signal<Region[]>([]);
  protected readonly cities = signal<City[]>([]);
  private countryId: string | null = null;

  /** Do'kon nomidan jonli slug preview. */
  protected readonly slug = signal('');

  protected readonly form = this.fb.nonNullable.group({
    // Shaxsiy
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    middleName: [''],
    phone: ['', [Validators.required, Validators.pattern(/^\d{9}$/)]],
    // Do'kon
    storeName: ['', Validators.required],
    shortDescription: ['', [Validators.required, Validators.maxLength(200)]],
    about: [''],
    storePhone: ['', [Validators.required, Validators.pattern(/^\d{9}$/)]],
    email: ['', Validators.email],
    // Manzil
    regionId: ['', Validators.required],
    cityId: ['', Validators.required],
    district: ['', Validators.required],
    street: ['', Validators.required],
    houseNumber: ['', Validators.required],
    referencePoint: [''],
  });

  constructor() {
    // Allaqachon ariza bergan bo'lsa: Active → panel, Pending → kabinet. Rejected/yo'q → qoladi.
    this.sellerStatus.load();
    effect(() => {
      // Ariza yangi yuborilgan bo'lsa — muvaffaqiyat ekranida qolamiz.
      if (this.succeeded()) return;
      const status = this.sellerStatus.status();
      if (!status) return;
      if (status.status === SellerStatus.Active) void this.router.navigateByUrl('/seller');
      else if (status.status === SellerStatus.Pending) void this.router.navigateByUrl('/account');
    });

    this.geo.getCountries().subscribe({
      next: (countries) => {
        this.countryId = countries[0]?.id ?? null;
        if (this.countryId) {
          this.geo.getRegions(this.countryId).subscribe((regions) => this.regions.set(regions));
        }
      },
    });

    this.form.controls.regionId.valueChanges.subscribe((regionId) => {
      this.form.controls.cityId.setValue('');
      this.cities.set([]);
      if (regionId) {
        this.geo.getCities(regionId).subscribe((cities) => this.cities.set(cities));
      }
    });

    this.form.controls.storeName.valueChanges.subscribe((name) =>
      this.slug.set(slugify(name ?? '')),
    );
  }

  /** Tasdiqlash qadami uchun joriy qiymatlar. */
  protected review() {
    return this.form.getRawValue();
  }

  protected regionName(): string {
    return this.regions().find((r) => r.id === this.form.controls.regionId.value)?.name ?? '—';
  }

  protected cityName(): string {
    return this.cities().find((c) => c.id === this.form.controls.cityId.value)?.name ?? '—';
  }

  /** Telefon maydonini faqat 9 raqamga cheklaydi. */
  protected onPhoneInput(controlName: 'phone' | 'storePhone', event: Event): void {
    const digits = (event.target as HTMLInputElement).value.replace(/\D/g, '').slice(0, 9);
    this.form.controls[controlName].setValue(digits);
  }

  protected next(): void {
    const fields = STEP_FIELDS[this.step()];
    const invalid = fields.some((name) => this.form.get(name)!.invalid);
    if (invalid) {
      fields.forEach((name) => this.form.get(name)!.markAsTouched());
      return;
    }
    if (this.step() < STEP_KEYS.length - 1) this.step.update((s) => s + 1);
  }

  protected back(): void {
    if (this.step() > 0) this.step.update((s) => s - 1);
  }

  protected goToStep(index: number): void {
    this.step.set(index);
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMessage.set(this.i18n.t('common.fillRequired'));
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);

    const v = this.form.getRawValue();
    const storeRequest: CreateStoreRequest = {
      name: v.storeName,
      description: v.shortDescription,
      slug: this.slug(),
      phoneNumber: `+998${v.storePhone}`,
      email: v.email || null,
      about: v.about || null,
      address: {
        cityId: v.cityId,
        district: v.district,
        street: v.street,
        houseNumber: v.houseNumber,
        referencePoint: v.referencePoint || null,
      },
    };

    this.stores.create(storeRequest).subscribe({
      next: (storeId) => this.createSeller(storeId, v.firstName, v.lastName, v.middleName, v.phone),
      error: (error: HttpErrorResponse) => this.handleError(error),
    });
  }

  private createSeller(
    storeId: string,
    firstName: string,
    lastName: string,
    middleName: string,
    phone: string,
  ): void {
    this.sellers
      .create({
        firstName,
        lastName,
        middleName: middleName || null,
        phone: `+998${phone}`,
        storeId,
      })
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.succeeded.set(true);
          // Account tugmasi darhol "Ariza ko'rilmoqda" ga o'tsin.
          this.sellerStatus.load(true);
        },
        error: (error: HttpErrorResponse) => this.handleError(error),
      });
  }

  private handleError(error: HttpErrorResponse): void {
    this.submitting.set(false);
    this.errorMessage.set(error.error?.detail ?? this.i18n.t('becomeSeller.submitError'));
  }
}
