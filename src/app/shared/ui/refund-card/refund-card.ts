import { Component, computed, input, output, signal, booleanAttribute } from '@angular/core';
import { Refund, RefundReasonName, RefundStatusName } from '@core/api/models/refund.models';
import { PricePipe } from '@shared/pipes/price.pipe';
import { TranslatePipe } from '@shared/pipes/translate.pipe';

export interface RefundReviewEvent {
  id: string;
  note: string;
}

interface StatusBadge {
  labelKey: string;
  chipClass: string;
}

const REASON_KEYS: Record<RefundReasonName, string> = {
  Damaged: 'refund.reason.damaged',
  NotAsDescribed: 'refund.reason.notAsDescribed',
  WrongItem: 'refund.reason.wrongItem',
  Dead: 'refund.reason.dead',
  Other: 'refund.reason.other',
};

const STATUS_BADGES: Record<RefundStatusName, StatusBadge> = {
  Pending: { labelKey: 'refund.status.pending', chipClass: 'bg-amber/20 text-neutral-900' },
  Approved: { labelKey: 'refund.status.approved', chipClass: 'bg-primary-100 text-primary-700' },
  Rejected: { labelKey: 'refund.status.rejected', chipClass: 'bg-terracotta/10 text-terracotta' },
  Refunded: { labelKey: 'refund.status.refunded', chipClass: 'bg-neutral-100 text-neutral-700' },
};

/** Bitta refund so'rovi kartasi. `reviewable` bo'lsa (Pending holatda) tasdiqlash/rad etish amallari. */
@Component({
  selector: 'app-refund-card',
  imports: [PricePipe, TranslatePipe],
  templateUrl: './refund-card.html',
})
export class RefundCard {
  readonly refund = input.required<Refund>();
  readonly reviewable = input(false, { transform: booleanAttribute });
  readonly busy = input(false, { transform: booleanAttribute });

  readonly approve = output<RefundReviewEvent>();
  readonly reject = output<RefundReviewEvent>();
  /** Tovar qabul qilindi → pul qaytadi (faqat Approved holatда). Faqat refund Id. */
  readonly confirmReceived = output<string>();

  /** Ochilgan panel: 'approve' | 'reject' | null. */
  protected readonly panel = signal<'approve' | 'reject' | null>(null);
  protected readonly note = signal('');

  protected readonly badge = computed(() => STATUS_BADGES[this.refund().status]);
  protected readonly reasonKey = computed(() => REASON_KEYS[this.refund().reason]);
  protected readonly isPending = computed(() => this.refund().status === 'Pending');
  /** Tasdiqlangan — mahsulot qaytishini kutmoqda, "qabul qildim" tugmasi ko'rinadi. */
  protected readonly isApproved = computed(() => this.refund().status === 'Approved');

  protected emitReceived(): void {
    this.confirmReceived.emit(this.refund().id);
  }

  protected open(panel: 'approve' | 'reject'): void {
    this.panel.set(panel);
    this.note.set('');
  }

  protected cancel(): void {
    this.panel.set(null);
    this.note.set('');
  }

  protected onNote(event: Event): void {
    this.note.set((event.target as HTMLTextAreaElement).value);
  }

  protected confirmApprove(): void {
    this.approve.emit({ id: this.refund().id, note: this.note().trim() });
  }

  protected confirmReject(): void {
    if (!this.note().trim()) return;
    this.reject.emit({ id: this.refund().id, note: this.note().trim() });
  }
}
