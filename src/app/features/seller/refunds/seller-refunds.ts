import { Component, inject, signal } from '@angular/core';
import { RefundsApiService } from '@core/api/refunds-api.service';
import { Refund, RefundStatus } from '@core/api/models/refund.models';
import { RefundCard, RefundReviewEvent } from '@shared/ui/refund-card/refund-card';
import { TranslatePipe } from '@shared/pipes/translate.pipe';

interface StatusTab {
  value: RefundStatus | null;
  labelKey: string;
}

const STATUS_TABS: readonly StatusTab[] = [
  { value: null, labelKey: 'refund.tab.all' },
  { value: RefundStatus.Pending, labelKey: 'refund.status.pending' },
  { value: RefundStatus.Approved, labelKey: 'refund.status.approved' },
  { value: RefundStatus.Rejected, labelKey: 'refund.status.rejected' },
  { value: RefundStatus.Refunded, labelKey: 'refund.status.refunded' },
];

/** Sotuvchi — o'z do'koni qaytarish so'rovlarini ko'rib chiqadi (`GET /refunds`). */
@Component({
  selector: 'app-seller-refunds',
  imports: [RefundCard, TranslatePipe],
  templateUrl: './seller-refunds.html',
})
export class SellerRefunds {
  private readonly api = inject(RefundsApiService);

  protected readonly statusTabs = STATUS_TABS;
  protected readonly items = signal<Refund[]>([]);
  protected readonly loading = signal(true);
  protected readonly status = signal<RefundStatus | null>(null);
  protected readonly busyId = signal<string | null>(null);

  constructor() {
    this.fetch();
  }

  protected selectStatus(value: RefundStatus | null): void {
    this.status.set(value);
    this.fetch();
  }

  protected onApprove(event: RefundReviewEvent): void {
    this.busyId.set(event.id);
    this.api.approve(event.id, event.note || null).subscribe({
      next: () => this.fetch(),
      error: () => this.busyId.set(null),
    });
  }

  protected onReject(event: RefundReviewEvent): void {
    this.busyId.set(event.id);
    this.api.reject(event.id, event.note).subscribe({
      next: () => this.fetch(),
      error: () => this.busyId.set(null),
    });
  }

  /** Tovar qabul qilindi → pul qaytadi (return-first yakuni). */
  protected onReceived(id: string): void {
    this.busyId.set(id);
    this.api.confirmReceived(id).subscribe({
      next: () => this.fetch(),
      error: () => this.busyId.set(null),
    });
  }

  private fetch(): void {
    this.loading.set(true);
    this.api.getAll(this.status()).subscribe({
      next: (list) => {
        this.items.set(list);
        this.loading.set(false);
        this.busyId.set(null);
      },
      error: () => {
        this.items.set([]);
        this.loading.set(false);
        this.busyId.set(null);
      },
    });
  }
}
