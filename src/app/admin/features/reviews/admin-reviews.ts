import { Component, inject, signal } from '@angular/core';
import { ReviewsApiService } from '@core/api/reviews-api.service';
import { AdminReview, ReviewStatus } from '@core/api/models/review.models';
import { UiPaginator } from '@shared/ui/paginator/paginator';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { I18nService } from '@core/i18n/i18n.service';

interface StatusTab {
  value: ReviewStatus | null;
  labelKey: string;
}

const STATUS_TABS: readonly StatusTab[] = [
  { value: null, labelKey: 'adminReviews.tab.all' },
  { value: ReviewStatus.Approved, labelKey: 'adminReviews.tab.visible' },
  { value: ReviewStatus.NotApproved, labelKey: 'adminReviews.tab.hidden' },
];

const PAGE_SIZE = 20;

/** Admin — sharh moderatsiyasi (post-moderatsiya): nomaqbul sharhni yashirish/qayta ko'rsatish. */
@Component({
  selector: 'app-admin-reviews',
  imports: [UiPaginator, TranslatePipe],
  templateUrl: './admin-reviews.html',
})
export class AdminReviews {
  private readonly api = inject(ReviewsApiService);
  private readonly i18n = inject(I18nService);

  protected readonly statusTabs = STATUS_TABS;
  protected readonly pageSize = PAGE_SIZE;
  protected readonly hiddenStatus = ReviewStatus.NotApproved;

  protected readonly items = signal<AdminReview[]>([]);
  protected readonly total = signal(0);
  protected readonly loading = signal(true);
  protected readonly status = signal<ReviewStatus | null>(null);
  protected readonly page = signal(1);
  protected readonly busyId = signal<string | null>(null);

  protected readonly stars = [1, 2, 3, 4, 5];

  constructor() {
    this.fetch();
  }

  protected selectStatus(value: ReviewStatus | null): void {
    this.status.set(value);
    this.page.set(1);
    this.fetch();
  }

  protected onPage(page: number): void {
    this.page.set(page);
    this.fetch();
  }

  protected hide(review: AdminReview): void {
    this.busyId.set(review.id);
    this.api.hideReview(review.id).subscribe({
      next: () => this.fetch(),
      error: () => this.busyId.set(null),
    });
  }

  protected show(review: AdminReview): void {
    this.busyId.set(review.id);
    this.api.showReview(review.id).subscribe({
      next: () => this.fetch(),
      error: () => this.busyId.set(null),
    });
  }

  protected formatDate(iso: string): string {
    const d = new Date(iso);
    return `${d.getDate()}-${this.i18n.month(d.getMonth())}, ${d.getFullYear()}`;
  }

  private fetch(): void {
    this.loading.set(true);
    this.api.getForAdmin(this.status(), this.page(), this.pageSize).subscribe({
      next: (result) => {
        this.items.set(result.data);
        this.total.set(result.total);
        this.loading.set(false);
        this.busyId.set(null);
      },
      error: () => {
        this.items.set([]);
        this.total.set(0);
        this.loading.set(false);
        this.busyId.set(null);
      },
    });
  }
}
