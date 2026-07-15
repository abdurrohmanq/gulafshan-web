import { Component, inject, output, input, signal, computed } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ReactiveFormsModule, NonNullableFormBuilder, Validators } from '@angular/forms';
import { forkJoin, of, switchMap } from 'rxjs';

import { RefundsApiService } from '@core/api/refunds-api.service';
import { RefundReason } from '@core/api/models/refund.models';
import { OrderItem } from '@core/api/models/order-detail.models';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { UiField } from '@shared/ui/form/field';

interface ReasonOption {
  value: RefundReason;
  labelKey: string;
}

interface Preview {
  file: File;
  url: string;
}

const REASONS: readonly ReasonOption[] = [
  { value: RefundReason.Damaged, labelKey: 'refund.reason.damaged' },
  { value: RefundReason.NotAsDescribed, labelKey: 'refund.reason.notAsDescribed' },
  { value: RefundReason.WrongItem, labelKey: 'refund.reason.wrongItem' },
  { value: RefundReason.Dead, labelKey: 'refund.reason.dead' },
  { value: RefundReason.Other, labelKey: 'refund.reason.other' },
];

const MAX_MEDIA = 5;

/** Mijoz refund so'rovi modal: sabab + izoh + isbot rasm(lar). Faqat Held oynasida qabul bo'ladi. */
@Component({
  selector: 'app-refund-request-dialog',
  imports: [ReactiveFormsModule, TranslatePipe, UiField],
  templateUrl: './refund-request-dialog.html',
})
export class RefundRequestDialog {
  private readonly api = inject(RefundsApiService);
  private readonly fb = inject(NonNullableFormBuilder);

  readonly item = input.required<OrderItem>();
  readonly close = output<void>();
  readonly submitted = output<void>();

  protected readonly reasons = REASONS;
  protected readonly maxMedia = MAX_MEDIA;

  protected readonly previews = signal<Preview[]>([]);
  protected readonly submitting = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = this.fb.group({
    reason: this.fb.control<RefundReason | null>(null, Validators.required),
    description: ['', [Validators.required, Validators.maxLength(1000)]],
  });

  protected readonly canSubmit = computed(() => this.previews().length > 0);

  protected pickReason(value: RefundReason): void {
    this.form.controls.reason.setValue(value);
  }

  protected onFiles(event: Event): void {
    const el = event.target as HTMLInputElement;
    const files = Array.from(el.files ?? []);
    const room = MAX_MEDIA - this.previews().length;
    const added = files.slice(0, room).map((file) => ({ file, url: URL.createObjectURL(file) }));
    this.previews.update((list) => [...list, ...added]);
    el.value = '';
  }

  protected removeFile(index: number): void {
    this.previews.update((list) => {
      const target = list[index];
      if (target) URL.revokeObjectURL(target.url);
      return list.filter((_, i) => i !== index);
    });
  }

  protected onClose(): void {
    this.previews().forEach((p) => URL.revokeObjectURL(p.url));
    this.close.emit();
  }

  protected submit(): void {
    this.error.set(null);
    if (this.form.invalid || this.previews().length === 0) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    this.submitting.set(true);

    const files = this.previews().map((p) => p.file);
    this.api
      .create({
        orderItemId: this.item().id,
        reason: value.reason as RefundReason,
        description: value.description.trim(),
      })
      .pipe(
        switchMap((id) =>
          files.length > 0 ? forkJoin(files.map((f) => this.api.uploadMedia(id, f))) : of([]),
        ),
      )
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.previews().forEach((p) => URL.revokeObjectURL(p.url));
          this.submitted.emit();
        },
        error: (err: HttpErrorResponse) => {
          this.submitting.set(false);
          // Backend aniq sababi bo'lsa (masalan qo'llab-quvvatlanmaydigan format) — o'shani ko'rsatamiz.
          this.error.set(err?.error?.detail ?? 'refund.error.submit');
        },
      });
  }
}
