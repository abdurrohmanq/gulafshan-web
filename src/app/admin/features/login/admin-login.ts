import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '@core/auth/auth.service';
import { I18nService } from '@core/i18n/i18n.service';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { UiLogo } from '@shared/ui/logo/logo';

/** Admin paneliga kirish (email + parol — Identity /auth/login). */
@Component({
  selector: 'app-admin-login',
  imports: [ReactiveFormsModule, TranslatePipe, UiLogo],
  templateUrl: './admin-login.html',
})
export class AdminLogin {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);

  protected readonly loading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    this.auth.login(this.form.getRawValue()).subscribe({
      next: () => {
        this.loading.set(false);
        if (this.auth.isAdminPanelUser()) {
          void this.router.navigateByUrl('/admin/dashboard');
        } else {
          this.auth.logout();
          this.errorMessage.set(this.i18n.t('adminLogin.noAccess'));
        }
      },
      error: (error: HttpErrorResponse) => {
        this.loading.set(false);
        this.errorMessage.set(error.error?.detail ?? this.i18n.t('adminLogin.invalidCreds'));
      },
    });
  }
}
