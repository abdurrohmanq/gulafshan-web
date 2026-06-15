import { Injectable, signal } from '@angular/core';

/**
 * Login modalini (telefon raqam kiritish) butun ilova bo'ylab ochish/yopish.
 * Guard'lar va header tugmasi shu service orqali modalni chaqiradi.
 */
@Injectable({ providedIn: 'root' })
export class AuthDialogService {
  private readonly _isOpen = signal(false);
  /** Modal ochiq holati. */
  readonly isOpen = this._isOpen.asReadonly();

  /** Muvaffaqiyatli kirgandan keyin yo'naltiriladigan URL (guard o'rnatadi). */
  private _redirectUrl: string | null = null;
  get redirectUrl(): string | null {
    return this._redirectUrl;
  }

  open(redirectUrl: string | null = null): void {
    this._redirectUrl = redirectUrl;
    this._isOpen.set(true);
  }

  close(): void {
    this._isOpen.set(false);
    this._redirectUrl = null;
  }
}
