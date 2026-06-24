import { Injectable } from '@angular/core';
import { environment } from '@env/environment';

// Yandex Maps tashqi, tiplanmagan global. `any` faqat shu modulda.
/* eslint-disable @typescript-eslint/no-explicit-any */
declare const ymaps: any;

/**
 * Yandex Maps JavaScript API'ni dinamik yuklaydi (kalit `environment.yandexMapsApiKey`).
 * Faqat xarita ko'rsatish uchun — geokodlash backend proxy orqali (GeoApiService).
 * Kalit bo'lmasa xizmat o'chiq (`enabled=false`).
 */
@Injectable({ providedIn: 'root' })
export class YandexMapsService {
  private loadPromise: Promise<void> | null = null;

  /** Kalit sozlangan bo'lsagina xarita ishlatiladi. */
  get enabled(): boolean {
    return !!environment.yandexMapsApiKey;
  }

  /** API script + ymaps.ready tayyor bo'lguncha kutadi. */
  async waitForReady(): Promise<void> {
    if (!this.enabled) throw new Error('Yandex Maps API kaliti sozlanmagan.');
    this.loadPromise ??= this.injectScript();
    await this.loadPromise;
    await new Promise<void>((resolve) => ymaps.ready(() => resolve()));
  }

  private injectScript(): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      const src = `https://api-maps.yandex.ru/2.1/?apikey=${environment.yandexMapsApiKey}&lang=ru_RU`;
      const existing = document.querySelector<HTMLScriptElement>(`script[data-yandex-maps]`);
      if (existing) {
        resolve();
        return;
      }
      const script = document.createElement('script');
      script.src = src;
      script.async = true;
      script.dataset['yandexMaps'] = 'true';
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Yandex Maps script yuklanmadi.'));
      document.head.appendChild(script);
    });
  }
}
