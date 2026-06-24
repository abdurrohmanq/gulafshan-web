import {
  Component,
  DestroyRef,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

import { GeoApiService } from '@core/api/geo-api.service';
import { City, GeocodeResult, Region } from '@core/api/models/geo.models';
import { SaveAddressRequest } from '@core/api/models/address.models';
import { YandexMapsService } from '@core/maps/yandex-maps.service';

import { UiField } from '@shared/ui/form/field';
import { TranslatePipe } from '@shared/pipes/translate.pipe';

// Yandex global — tashqi, tiplanmagan. `any` faqat shu yerda (xarita DOM komponentda).
/* eslint-disable @typescript-eslint/no-explicit-any */
declare const ymaps: any;

/** Toshkent markazi — xarita default markazi. */
const TASHKENT_CENTER: [number, number] = [41.2995, 69.2401];

/**
 * Manzil tanlash: Yandex xaritadan pin (ixtiyoriy) + qo'lda forma. Xaritada joy
 * belgilanib "Tasdiqlash" bosilgach koordinata olinadi va manzil avtomat to'ladi.
 */
@Component({
  selector: 'app-address-picker',
  imports: [ReactiveFormsModule, DecimalPipe, UiField, TranslatePipe],
  templateUrl: './address-picker.html',
})
export class AddressPicker {
  private readonly fb = inject(FormBuilder);
  private readonly geoApi = inject(GeoApiService);
  private readonly yandex = inject(YandexMapsService);
  private readonly destroyRef = inject(DestroyRef);

  /** Ota saqlash jarayonini ko'rsatadi (Saqlash tugmasi spinner). */
  readonly saving = input(false);

  readonly save = output<SaveAddressRequest>();
  readonly cancel = output<void>();

  protected readonly mapEnabled = this.yandex.enabled;
  protected readonly regions = signal<Region[]>([]);
  protected readonly cities = signal<City[]>([]);
  protected readonly regionId = signal('');
  protected readonly geocoding = signal(false);
  protected readonly locating = signal(false);
  protected readonly searchQuery = signal('');
  protected readonly searching = signal(false);

  protected readonly lat = signal<number | null>(null);
  protected readonly lng = signal<number | null>(null);
  /** Koordinata tasdiqlangan (xaritadan olingan) bo'lsa. */
  protected readonly hasLocation = computed(() => this.lat() !== null && this.lng() !== null);

  private map: any = null;
  private placemark: any = null;

  protected readonly form = this.fb.nonNullable.group({
    label: ['Uy', Validators.required],
    cityId: ['', Validators.required],
    district: ['', Validators.required],
    street: ['', Validators.required],
    houseNumber: ['', Validators.required],
    entrance: [''],
    floor: [''],
    flat: [''],
    doorphone: [''],
    referencePoint: [''],
    isDefault: [false],
  });

  constructor() {
    this.loadRegions();
    afterNextRender(() => {
      if (this.mapEnabled) void this.initMap();
    });
    this.destroyRef.onDestroy(() => this.map?.destroy());
  }

  // ── Geo dropdown ──
  private loadRegions(): void {
    this.geoApi.getCountries().subscribe((countries) => {
      const uz = countries.find((c) => c.code === 'UZ') ?? countries[0];
      if (uz) this.geoApi.getRegions(uz.id).subscribe((regions) => this.regions.set(regions));
    });
  }

  protected onRegionChange(regionId: string): void {
    this.regionId.set(regionId);
    this.form.controls.cityId.setValue('');
    this.cities.set([]);
    if (regionId) this.geoApi.getCities(regionId).subscribe((cities) => this.cities.set(cities));
  }

  // ── Xarita ──
  private async initMap(): Promise<void> {
    try {
      await this.yandex.waitForReady();
    } catch {
      return;
    }
    this.map = new ymaps.Map('address-map', {
      center: TASHKENT_CENTER,
      zoom: 12,
      controls: ['zoomControl'],
    });

    this.placemark = new ymaps.Placemark(TASHKENT_CENTER, {}, {
      preset: 'islands#greenDotIcon',
      draggable: true,
    });
    this.map.geoObjects.add(this.placemark);

    // Pin ko'chirilsa/xarita bosilsa — faqat joyni belgilaymiz (tasdiqlash tugma bilan).
    this.placemark.events.add('dragend', () => this.markPinChanged());
    this.map.events.add('click', (e: any) => this.movePin(e.get('coords'), false));
  }

  /** Pin'ni berilgan koordinataga ko'chiradi (markazni ham, agar so'ralsa). */
  private movePin(coords: [number, number], recenter: boolean): void {
    this.placemark?.geometry.setCoordinates(coords);
    if (recenter) this.map?.setCenter(coords, 16);
    this.markPinChanged();
  }

  /** Pin pozitsiyasi o'zgardi — eski tasdiqlangan koordinata endi dolzarb emas. */
  private markPinChanged(): void {
    this.lat.set(null);
    this.lng.set(null);
  }

  /** Qidiruv — manzil matnini (backend proxy) geokodlaydi, pin'ni ko'chiradi va formani to'ldiradi. */
  protected async onSearch(): Promise<void> {
    const query = this.searchQuery().trim();
    if (!query) return;
    this.searching.set(true);
    try {
      const result = await firstValueFrom(this.geoApi.geocode(query));
      if (result) {
        this.movePin([result.latitude, result.longitude], true);
        this.lat.set(result.latitude);
        this.lng.set(result.longitude);
        this.fillForm(result);
      }
    } finally {
      this.searching.set(false);
    }
  }

  /** "Tasdiqlash" — pin koordinatasini oladi va manzilni reverse geocode bilan to'ldiradi. */
  protected async confirmLocation(): Promise<void> {
    if (!this.placemark) return;
    const [lat, lng] = this.placemark.geometry.getCoordinates();
    this.lat.set(lat);
    this.lng.set(lng);

    this.geocoding.set(true);
    try {
      const geo = await firstValueFrom(this.geoApi.reverseGeocode(lat, lng));
      if (geo) this.fillForm(geo);
    } finally {
      this.geocoding.set(false);
    }
  }

  /** Geokod natijasidan manzil maydonlarini to'ldiradi (mavjudlarini ustiga yozadi). */
  private fillForm(geo: GeocodeResult): void {
    if (geo.street) this.form.controls.street.setValue(geo.street);
    if (geo.house) this.form.controls.houseNumber.setValue(geo.house);
    if (geo.district) this.form.controls.district.setValue(geo.district);
    this.matchRegionAndCity(geo);
  }

  /** "Mening joylashuvim" — brauzer geolokatsiyasi, so'ng avtomatik tasdiqlash. */
  protected useMyLocation(): void {
    if (!navigator.geolocation || !this.mapEnabled) return;
    this.locating.set(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        this.movePin([pos.coords.latitude, pos.coords.longitude], true);
        await this.confirmLocation();
        this.locating.set(false);
      },
      () => this.locating.set(false),
    );
  }

  /**
   * Geokod natijasidan viloyat + tumanni dropdown qiymatlariga moslashtirish.
   * Yandex ruscha qaytaradi, bizning `nameRu` ham ruscha — shularni solishtiramiz.
   * Avval viloyat topiladi → shaharlar yuklanadi → keyin tuman topiladi (bizning "city" = tuman).
   */
  private matchRegionAndCity(geo: GeocodeResult): void {
    const region = this.findByName(this.regions(), geo.region);
    if (!region) return;

    this.regionId.set(region.id);
    this.form.controls.cityId.setValue('');

    this.geoApi.getCities(region.id).subscribe((cities) => {
      this.cities.set(cities);
      // Bizning "city" aslida tuman/район — Yandex 'district' bilan, keyin 'city' bilan solishtiramiz.
      const match = this.findByName(cities, geo.district) ?? this.findByName(cities, geo.city);
      if (match) this.form.controls.cityId.setValue(match.id);
    });
  }

  /** Nomni (ruscha/lotin) ro'yxatdagi elementga moslaydi — avval aniq, keyin qisman. */
  private findByName<T extends { name: string; nameRu: string }>(list: T[], target: string): T | undefined {
    const t = this.normalize(target);
    if (!t) return undefined;

    const indexed = list.map((item) => ({
      item,
      names: [item.nameRu, item.name].map((n) => this.normalize(n)).filter(Boolean),
    }));

    return (
      indexed.find((x) => x.names.some((n) => n === t))?.item ??
      indexed.find((x) => x.names.some((n) => n.includes(t) || t.includes(n)))?.item
    );
  }

  /** Suffiks so'zlar (район/tuman/город/область...) + probel/punktuatsiyani olib tashlaydi. */
  private normalize(value: string): string {
    return (value || '')
      .toLowerCase()
      .replace(/район|туман|tumani|tuman|шаҳри|shahri|город|гп|область|обл|viloyati|вилояти/g, '')
      .replace(/[^a-zа-яё0-9]/g, '')
      .trim();
  }

  // ── Saqlash ──
  protected onSave(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.save.emit({
      label: v.label,
      cityId: v.cityId,
      district: v.district.trim(),
      street: v.street.trim(),
      houseNumber: v.houseNumber.trim(),
      entrance: v.entrance.trim() || null,
      floor: v.floor.trim() || null,
      flat: v.flat.trim() || null,
      doorphone: v.doorphone.trim() || null,
      referencePoint: v.referencePoint.trim() || null,
      latitude: this.lat(),
      longitude: this.lng(),
      isDefault: v.isDefault,
    });
  }

  protected onCancel(): void {
    this.cancel.emit();
  }
}
