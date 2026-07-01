import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RefundsApiService } from '@core/api/refunds-api.service';
import { Refund } from '@core/api/models/refund.models';
import { RefundCard } from '@shared/ui/refund-card/refund-card';
import { TranslatePipe } from '@shared/pipes/translate.pipe';

/** Mijoz — o'z qaytarish so'rovlari (`GET /refunds/mine`). */
@Component({
  selector: 'app-my-refunds',
  imports: [RouterLink, RefundCard, TranslatePipe],
  templateUrl: './my-refunds.html',
})
export class MyRefunds {
  private readonly api = inject(RefundsApiService);

  protected readonly items = signal<Refund[]>([]);
  protected readonly loading = signal(true);

  constructor() {
    this.api.getMine().subscribe({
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
