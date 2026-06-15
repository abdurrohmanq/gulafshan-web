import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthDialogService } from '@core/auth/auth-dialog.service';
import { AuthService } from '@core/auth/auth.service';
import { I18nService } from '@core/i18n/i18n.service';
import { TranslatePipe } from '@shared/pipes/translate.pipe';

/**
 * Telefon raqam orqali kirish modali (parolsiz). Header "Kirish" tugmasi yoki
 * himoyalangan route guard'i ochadi. Muvaffaqiyatda redirectUrl bo'lsa yo'naltiradi.
 */
@Component({
  selector: 'app-login-dialog',
  imports: [ReactiveFormsModule, TranslatePipe],
  templateUrl: './login-dialog.html',
})
export class LoginDialog {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  protected readonly dialog = inject(AuthDialogService);

  protected readonly loading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly form = this.fb.group({
    phone: ['', [Validators.required, Validators.pattern(/^\d{9}$/)]],
  });

  /** Faqat raqam, 9  taga cheklab — +998 dan keyingi qism. */
  protected onPhoneInput(event: Event): void {
    const digits = (event.target as HTMLInputElement).value.replace(/\D/g, '').slice(0, 9);
    this.form.controls.phone.setValue(digits);
  }

  protected close(): void {
    this.dialog.close();
    this.form.reset();
    this.errorMessage.set(null);
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    const phoneNumber = `+998${this.form.getRawValue().phone}`;

    this.auth.authenticate({ phoneNumber }).subscribe({
      next: () => {
        this.loading.set(false);
        const redirect = this.dialog.redirectUrl;
        this.close();
        if (redirect) void this.router.navigateByUrl(redirect);
      },
      error: (error: HttpErrorResponse) => {
        this.loading.set(false);
        this.errorMessage.set(error.error?.detail ?? this.i18n.t('auth.error'));
      },
    });
  }
}
