import { Component, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { EarningsApiService } from '@core/api/earnings-api.service';
import { SellerBalance, SellerEarning, EarningStatusName } from '@core/api/models/earning.models';
import { I18nService } from '@core/i18n/i18n.service';
import { PricePipe } from '@shared/pipes/price.pipe';
import { TranslatePipe } from '@shared/pipes/translate.pipe';

interface StatusBadge {
  labelKey: string;
  chipClass: string;
}

const STATUS_BADGES: Record<EarningStatusName, StatusBadge> = {
  Pending: { labelKey: 'earning.status.pending', chipClass: 'bg-neutral-100 text-neutral-600' },
  Held: { labelKey: 'earning.status.held', chipClass: 'bg-amber/20 text-neutral-900' },
  Available: { labelKey: 'earning.status.available', chipClass: 'bg-primary-100 text-primary-700' },
  PaidOut: { labelKey: 'earning.status.paidOut', chipClass: 'bg-neutral-100 text-neutral-700' },
  Reversed: { labelKey: 'earning.status.reversed', chipClass: 'bg-terracotta/10 text-terracotta' },
};

/** Sotuvchi — balans (Held/Available/PaidOut) + daromad ledger'i. */
@Component({
  selector: 'app-seller-earnings',
  imports: [PricePipe, TranslatePipe],
  templateUrl: './seller-earnings.html',
})
export class SellerEarnings {
  private readonly api = inject(EarningsApiService);
  private readonly i18n = inject(I18nService);

  protected readonly balance = signal<SellerBalance | null>(null);
  protected readonly earnings = signal<SellerEarning[]>([]);
  protected readonly loading = signal(true);

  constructor() {
    forkJoin({ balance: this.api.getBalance(), earnings: this.api.getEarnings() }).subscribe({
      next: ({ balance, earnings }) => {
        this.balance.set(balance);
        this.earnings.set(earnings);
        this.loading.set(false);
      },
      error: () => {
        this.balance.set({ held: 0, available: 0, paidOut: 0 });
        this.earnings.set([]);
        this.loading.set(false);
      },
    });
  }

  protected statusBadge(status: EarningStatusName): StatusBadge {
    return STATUS_BADGES[status];
  }

  protected formatDate(iso: string): string {
    const d = new Date(iso);
    return `${d.getDate()}-${this.i18n.month(d.getMonth())}`;
  }
}
