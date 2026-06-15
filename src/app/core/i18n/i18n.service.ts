import { Injectable, signal } from '@angular/core';

export type Lang = 'uz' | 'ru' | 'en';

/** Tekis (nuqtali kalitli) tarjima lug'ati: { 'header.cart': 'Savat' }. */
export type TranslationDict = Record<string, string>;

export interface LanguageOption {
  readonly code: Lang;
  readonly label: string;
  readonly short: string;
}

const STORAGE_KEY = 'gulafshan.lang';
const DEFAULT_LANG: Lang = 'uz';

/** Sana formatlash uchun lokalizatsiya (kun/oy nomlari). */
const MONTHS: Record<Lang, readonly string[]> = {
  uz: ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'],
  ru: ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};
const WEEKDAYS: Record<Lang, readonly string[]> = {
  uz: ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'],
  ru: ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
};

/** Tilni faqat tanlanganda yuklaymiz (code-splitting — tarjimalar alohida chunk). */
const LOADERS: Record<Lang, () => Promise<{ default: TranslationDict }>> = {
  uz: () => import('./translations/uz'),
  ru: () => import('./translations/ru'),
  en: () => import('./translations/en'),
};

/**
 * Signal-asosida i18n. Tashqi kutubxonasiz, zoneless/signals bilan to'liq mos.
 * Til almashtirilganda lug'at signal yangilanadi → `translate` pipe darhol qayta render qiladi.
 */
@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly _lang = signal<Lang>(DEFAULT_LANG);
  private readonly _dict = signal<TranslationDict>({});

  /** Joriy til (faqat o'qish uchun). Backenddan kelgan ko'p tilli matnlar uchun ham ishlatiladi. */
  readonly lang = this._lang.asReadonly();

  readonly languages: readonly LanguageOption[] = [
    { code: 'uz', label: "O'zbekcha", short: 'UZ' },
    { code: 'ru', label: 'Русский', short: 'RU' },
    { code: 'en', label: 'English', short: 'EN' },
  ];

  /** App init: localStorage'dagi yoki default tilni yuklaydi. */
  async init(): Promise<void> {
    await this.use(this.readSavedLang());
  }

  /** Tilni almashtiradi va eslab qoladi. */
  async use(lang: Lang): Promise<void> {
    if (lang === this._lang() && Object.keys(this._dict()).length > 0) return;
    const module = await LOADERS[lang]();
    this._dict.set(module.default);
    this._lang.set(lang);
    if (typeof localStorage !== 'undefined') localStorage.setItem(STORAGE_KEY, lang);
    if (typeof document !== 'undefined') document.documentElement.lang = lang;
  }

  /** Kalitni tarjima qiladi. Topilmasa kalitni qaytaradi. `{param}` o'rniga qiymat qo'yadi. */
  t(key: string, params?: Record<string, string | number>): string {
    let value = this._dict()[key] ?? key;
    if (params) {
      for (const name in params) {
        value = value.split(`{${name}}`).join(String(params[name]));
      }
    }
    return value;
  }

  /** Joriy tildagi oy nomi (0 = yanvar). */
  month(index: number): string {
    return MONTHS[this._lang()][index] ?? '';
  }

  /** Joriy tildagi hafta kuni (0 = yakshanba). */
  weekday(index: number): string {
    return WEEKDAYS[this._lang()][index] ?? '';
  }

  /** Backenddan kelgan uz/ru/en maydonlardan joriy tilga mosini tanlaydi (bo'sh bo'lsa uz fallback). */
  pick(uz: string, ru?: string | null, en?: string | null): string {
    switch (this._lang()) {
      case 'ru':
        return ru?.trim() || uz;
      case 'en':
        return en?.trim() || uz;
      default:
        return uz;
    }
  }

  private readSavedLang(): Lang {
    if (typeof localStorage === 'undefined') return DEFAULT_LANG;
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'uz' || saved === 'ru' || saved === 'en' ? saved : DEFAULT_LANG;
  }
}
