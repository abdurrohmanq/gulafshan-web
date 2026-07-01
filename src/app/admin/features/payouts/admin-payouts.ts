import { Component, inject, signal } from '@angular/core';
import { switchMap } from 'rxjs';
import { PayoutsApiService } from '@core/api/payouts-api.service';
import { PendingPayout } from '@core/api/models/payout.models';
import { PricePipe } from '@shared/pipes/price.pipe';
import { TranslatePipe } from '@shared/pipes/translate.pipe';

/**
 * Admin — sotuvchilarga to'lov (payout). Available daromadi bor sotuvchilar ro'yxati;
 * to'lov modalida bank o'tkazma raqami kiritiladi → payout yaratiladi va yakunlanadi (bir amalda).
 */
@Component({
  selector: 'app-admin-payouts',
  imports: [PricePipe, TranslatePipe],
  templateUrl: './admin-payouts.html',
})
export class AdminPayouts {
  private readonly api = inject(PayoutsApiService);

  protected readonly items = signal<PendingPayout[]>([]);
  protected readonly loading = signal(true);

  /** To'lov modali ochilgan sotuvchi (yoki null). */
  protected readonly active = signal<PendingPayout | null>(null);
  protected readonly reference = signal('');
  protected readonly processing = signal(false);
  protected readonly error = signal<string | null>(null);

  constructor() {
    this.fetch();
  }

  protected openPay(payout: PendingPayout): void {
    this.active.set(payout);
    this.reference.set('');
    this.error.set(null);
  }

  protected closePay(): void {
    if (this.processing()) return;
    this.active.set(null);
  }

  protected onReference(event: Event): void {
    this.reference.set((event.target as HTMLInputElement).value);
  }

  protected confirm(): void {
    const seller = this.active();
    const reference = this.reference().trim();
    if (!seller || !reference) return;

    this.processing.set(true);
    this.error.set(null);
    this.api
      .create(seller.sellerId)
      .pipe(switchMap((payoutId) => this.api.complete(payoutId, reference)))
      .subscribe({
        next: () => {
          this.processing.set(false);
          this.active.set(null);
          this.fetch();
        },
        error: () => {
          this.processing.set(false);
          this.error.set('adminPayouts.error');
        },
      });
  }

  private fetch(): void {
    this.loading.set(true);
    this.api.getPending().subscribe({
      next: (list) => {
        this.items.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.items.set([]);
        this.loading.set(false);
      },
    });
  }
}
