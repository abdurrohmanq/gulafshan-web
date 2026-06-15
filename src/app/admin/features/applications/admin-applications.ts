import { Component, computed, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { SellersApiService } from '@core/api/sellers-api.service';
import { SellerApplication, SellerStatus } from '@core/api/models/seller.models';
import { AdminCountsService } from '../../core/admin-counts.service';
import { UiPaginator } from '@shared/ui/paginator/paginator';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { I18nService } from '@core/i18n/i18n.service';

interface StatusTab {
  status: SellerStatus;
  labelKey: string;
}

const TABS: readonly StatusTab[] = [
  { status: SellerStatus.Pending, labelKey: 'adminApps.tab.pending' },
  { status: SellerStatus.Active, labelKey: 'adminApps.tab.approved' },
  { status: SellerStatus.Rejected, labelKey: 'adminApps.tab.rejected' },
];

const PAGE_SIZE = 10;

type ModalState = { type: 'approve' | 'reject'; seller: SellerApplication } | null;

/** Admin — sotuvchi arizalari: status tablari, tasdiqlash/rad etish modallar bilan. */
@Component({
  selector: 'app-admin-applications',
  imports: [UiPaginator, TranslatePipe],
  templateUrl: './admin-applications.html',
})
export class AdminApplications {
  private readonly api = inject(SellersApiService);
  private readonly adminCounts = inject(AdminCountsService);
  private readonly i18n = inject(I18nService);

  protected readonly status = SellerStatus;
  protected readonly tabs = TABS;
  protected readonly pageSize = PAGE_SIZE;

  protected readonly items = signal<SellerApplication[]>([]);
  protected readonly total = signal(0);
  protected readonly loading = signal(true);
  protected readonly activeTab = signal<SellerStatus>(SellerStatus.Pending);
  protected readonly page = signal(1);
  protected readonly counts = signal<Record<number, number>>({});

  protected readonly modal = signal<ModalState>(null);
  protected readonly rejectReason = signal('');
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  constructor() {
    this.loadCounts();
    this.fetch();
  }

  protected count(status: SellerStatus): number {
    return this.counts()[status] ?? 0;
  }

  protected fullName(s: SellerApplication): string {
    return `${s.lastName} ${s.firstName}`.trim();
  }

  protected formatDate(iso: string): string {
    const d = new Date(iso);
    return `${d.getDate()}-${this.i18n.month(d.getMonth())} ${d.getFullYear()}`;
  }

  protected selectTab(status: SellerStatus): void {
    if (status === this.activeTab()) return;
    this.activeTab.set(status);
    this.page.set(1);
    this.fetch();
  }

  protected onPage(page: number): void {
    this.page.set(page);
    this.fetch();
  }

  protected openApprove(seller: SellerApplication): void {
    this.errorMessage.set(null);
    this.modal.set({ type: 'approve', seller });
  }

  protected openReject(seller: SellerApplication): void {
    this.errorMessage.set(null);
    this.rejectReason.set('');
    this.modal.set({ type: 'reject', seller });
  }

  protected closeModal(): void {
    if (this.submitting()) return;
    this.modal.set(null);
  }

  protected confirmApprove(): void {
    const current = this.modal();
    if (current?.type !== 'approve') return;
    this.run(this.api.approve(current.seller.id));
  }

  protected confirmReject(): void {
    const current = this.modal();
    if (current?.type !== 'reject') return;
    const reason = this.rejectReason().trim();
    if (!reason) {
      this.errorMessage.set(this.i18n.t('adminApps.reasonRequired'));
      return;
    }
    this.run(this.api.reject(current.seller.id, reason));
  }

  protected onReasonInput(event: Event): void {
    this.rejectReason.set((event.target as HTMLTextAreaElement).value);
  }

  private run(action: ReturnType<SellersApiService['approve']>): void {
    this.submitting.set(true);
    this.errorMessage.set(null);
    action.subscribe({
      next: () => {
        this.submitting.set(false);
        this.modal.set(null);
        this.loadCounts();
        this.fetch();
      },
      error: (error: HttpErrorResponse) => {
        this.submitting.set(false);
        this.errorMessage.set(error.error?.detail ?? this.i18n.t('adminApps.actionError'));
      },
    });
  }

  private loadCounts(): void {
    forkJoin(TABS.map((tab) => this.api.countByStatus(tab.status))).subscribe({
      next: (totals) => {
        const map: Record<number, number> = {};
        TABS.forEach((tab, i) => (map[tab.status] = totals[i]));
        this.counts.set(map);
        // Sidebar badge'ini ham sinxronlaymiz (qo'shimcha so'rovsiz).
        this.adminCounts.pendingApplications.set(map[SellerStatus.Pending] ?? 0);
      },
    });
  }

  private fetch(): void {
    this.loading.set(true);
    this.api.listByStatus(this.activeTab(), this.page(), this.pageSize).subscribe({
      next: (result) => {
        this.items.set(result.data);
        this.total.set(result.total);
        this.loading.set(false);
      },
      error: () => {
        this.items.set([]);
        this.total.set(0);
        this.loading.set(false);
      },
    });
  }
}
