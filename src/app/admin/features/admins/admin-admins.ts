import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';

import { AdminsApiService, AdminUser } from '../../core/admins-api.service';
import { AuthService } from '@core/auth/auth.service';
import { I18nService } from '@core/i18n/i18n.service';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { UiField } from '@shared/ui/form/field';

/** Admin — adminlar boshqaruvi (faqat SuperAdmin): ro'yxat + qo'shish + huquqdan mahrum qilish. */
@Component({
  selector: 'app-admin-admins',
  imports: [ReactiveFormsModule, TranslatePipe, UiField],
  templateUrl: './admin-admins.html',
})
export class AdminAdmins {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(AdminsApiService);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);

  protected readonly admins = signal<AdminUser[]>([]);
  protected readonly loading = signal(true);
  protected readonly modalOpen = signal(false);
  protected readonly saving = signal(false);
  protected readonly removingId = signal<string | null>(null);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly currentUserId = computed(() => this.auth.currentUser()?.id ?? '');

  protected readonly form = this.fb.nonNullable.group({
    fullName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    role: ['Admin' as 'Admin' | 'SuperAdmin'],
  });

  constructor() {
    this.load();
  }

  protected isSuperAdmin(admin: AdminUser): boolean {
    return admin.roles.includes('SuperAdmin');
  }

  protected roleLabel(admin: AdminUser): string {
    return this.i18n.t(this.isSuperAdmin(admin) ? 'adminAdmins.role.superAdmin' : 'adminAdmins.role.admin');
  }

  protected formatDate(iso: string): string {
    const d = new Date(iso);
    return `${d.getDate()}-${this.i18n.month(d.getMonth())} ${d.getFullYear()}`;
  }

  protected openCreate(): void {
    this.errorMessage.set(null);
    this.form.reset({ fullName: '', email: '', password: '', role: 'Admin' });
    this.modalOpen.set(true);
  }

  protected closeModal(): void {
    if (!this.saving()) this.modalOpen.set(false);
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.errorMessage.set(null);
    this.api.create(this.form.getRawValue()).subscribe({
      next: () => {
        this.saving.set(false);
        this.modalOpen.set(false);
        this.load();
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        this.errorMessage.set(error.error?.detail ?? this.i18n.t('adminAdmins.createError'));
      },
    });
  }

  protected remove(admin: AdminUser): void {
    if (!confirm(this.i18n.t('adminAdmins.removeConfirm', { name: admin.fullName || admin.email }))) return;
    this.removingId.set(admin.id);
    this.api.remove(admin.id).subscribe({
      next: () => {
        this.removingId.set(null);
        this.load();
      },
      error: (error: HttpErrorResponse) => {
        this.removingId.set(null);
        alert(error.error?.detail ?? this.i18n.t('adminAdmins.removeError'));
      },
    });
  }

  private load(): void {
    this.loading.set(true);
    this.api.getAll().subscribe({
      next: (admins) => {
        this.admins.set(admins);
        this.loading.set(false);
      },
      error: () => {
        this.admins.set([]);
        this.loading.set(false);
      },
    });
  }
}
