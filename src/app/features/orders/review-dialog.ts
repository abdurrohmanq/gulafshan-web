import { Component, inject, input, output, signal } from '@angular/core';

import { ReviewsApiService } from '@core/api/reviews-api.service';
import { OrderItem } from '@core/api/models/order-detail.models';
import { TranslatePipe } from '@shared/pipes/translate.pipe';

/** Yetkazilgan buyurtma elementiga sharh yozish modali: yulduz reyting + ixtiyoriy izoh. */
@Component({
  selector: 'app-review-dialog',
  imports: [TranslatePipe],
  templateUrl: './review-dialog.html',
})
export class ReviewDialog {
  private readonly api = inject(ReviewsApiService);

  readonly item = input.required<OrderItem>();
  readonly close = output<void>();
  readonly submitted = output<void>();

  protected readonly stars = [1, 2, 3, 4, 5] as const;

  protected readonly rating = signal(0);
  protected readonly hover = signal(0);
  protected readonly comment = signal('');
  protected readonly submitting = signal(false);
  protected readonly error = signal<string | null>(null);

  protected setComment(event: Event): void {
    this.comment.set((event.target as HTMLTextAreaElement).value);
  }

  protected submit(): void {
    if (this.rating() === 0 || this.submitting()) return;
    this.submitting.set(true);
    this.error.set(null);

    this.api.createReview(this.item().id, this.rating(), this.comment().trim() || null).subscribe({
      next: () => {
        this.submitting.set(false);
        this.submitted.emit();
      },
      error: () => {
        this.submitting.set(false);
        this.error.set('review.dialog.error');
      },
    });
  }
}
