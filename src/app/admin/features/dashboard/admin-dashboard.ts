import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminIcon, AdminIconName } from '../../ui/admin-icon';
import { CategoryDonut, DonutSegment } from './category-donut';
import { ChartLabel, SalesLineChart } from './sales-line-chart';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { ClickOutsideDirective } from '@shared/directives/click-outside.directive';
import { I18nService } from '@core/i18n/i18n.service';
import { DashboardApiService } from '@core/api/dashboard-api.service';
import { DashboardPeriod, DashboardReport, Metric, RevenuePoint } from '@core/api/models/dashboard.models';

interface KpiCardView {
  label: string;
  value: string;
  unit?: string;
  trend: { up: boolean; text: string };
  icon: AdminIconName;
  tile: string;
}

interface AttentionView {
  icon: AdminIconName;
  toneClass: string;
  tileClass: string;
  title: string;
  sub: string;
  count: number;
  link: string;
}

const PERIODS: readonly DashboardPeriod[] = ['Today', 'Week', 'Month', 'Year'];

const PERIOD_KEYS: Record<DashboardPeriod, string> = {
  Today: 'adminDash.period.today',
  Week: 'adminDash.period.week',
  Month: 'adminDash.period.month',
  Year: 'adminDash.period.year',
};

const SUBTITLE_KEYS: Record<DashboardPeriod, string> = {
  Today: 'adminDash.subtitle.today',
  Week: 'adminDash.subtitle.week',
  Month: 'adminDash.subtitle.month',
  Year: 'adminDash.subtitle.year',
};

/** Donut segment ranglari (brend palitrasi). */
const PALETTE = ['#1B4332', '#40916C', '#95A985', '#E9C46A', '#4A7BA6', '#C8553D'];

/** Admin boshqaruv paneli: KPI + grafiklar + diqqat. Ma'lumot: GET /reports/dashboard. */
@Component({
  selector: 'app-admin-dashboard',
  imports: [RouterLink, AdminIcon, SalesLineChart, CategoryDonut, TranslatePipe, ClickOutsideDirective],
  templateUrl: './admin-dashboard.html',
})
export class AdminDashboard {
  private readonly i18n = inject(I18nService);
  private readonly api = inject(DashboardApiService);

  protected readonly periods = PERIODS;
  protected readonly period = signal<DashboardPeriod>('Month');
  protected readonly periodOpen = signal(false);
  protected readonly loading = signal(true);
  private readonly report = signal<DashboardReport | null>(null);

  protected readonly today = computed(() => {
    const d = new Date();
    return `${d.getDate()} ${this.i18n.month(d.getMonth())}, ${d.getFullYear()}`;
  });

  protected readonly chartSubtitleKey = computed(() => SUBTITLE_KEYS[this.period()]);

  constructor() {
    this.load(this.period());
  }

  protected periodKey(period: DashboardPeriod): string {
    return PERIOD_KEYS[period];
  }

  protected selectPeriod(period: DashboardPeriod): void {
    this.period.set(period);
    this.periodOpen.set(false);
    this.load(period);
  }

  // ─── KPI kartalari ───
  protected readonly kpis = computed<KpiCardView[]>(() => {
    const k = this.report()?.kpis;
    return [
      this.kpiCard('adminDash.kpi.sales', k?.revenue, 'receipt', 'bg-primary-100 text-primary-700', true),
      this.kpiCard('adminDash.kpi.orders', k?.orders, 'box', 'bg-[#E7EEF6] text-info', false),
      this.kpiCard('adminDash.kpi.sellers', k?.newSellers, 'store', 'bg-[#EEF1E9] text-[#5E7048]', false),
      this.kpiCard('adminDash.kpi.commission', k?.commission, 'percent', 'bg-[#FBF3DF] text-[#A9802F]', true),
    ];
  });

  // ─── Grafik (chiziq) + jami ───
  protected readonly chart = computed(() => {
    const series = this.report()?.revenueSeries ?? [];
    return {
      line: series.map((p) => p.value),
      labels: buildLabels(series),
      total: formatCompact(this.report()?.revenueTotal ?? 0),
    };
  });

  // ─── Donut segmentlari ───
  protected readonly segments = computed<DonutSegment[]>(() =>
    (this.report()?.topCategories ?? []).map((c, i) => ({
      label: c.name,
      value: c.sharePercent,
      color: PALETTE[i % PALETTE.length],
    })),
  );

  // ─── Diqqat talab qiladi ───
  protected readonly attention = computed<AttentionView[]>(() => {
    const a = this.report()?.attention;
    return [
      { icon: 'usercheck', toneClass: 'text-terracotta', tileClass: 'bg-terracotta/10 text-terracotta', title: 'adminDash.att.applications', sub: 'adminDash.att.applicationsSub', count: a?.pendingApplications ?? 0, link: '/admin/applications' },
      { icon: 'wallet', toneClass: 'text-[#A9802F]', tileClass: 'bg-[#FBF3DF] text-[#A9802F]', title: 'adminDash.att.payments', sub: 'adminDash.att.paymentsSub', count: a?.pendingPayments ?? 0, link: '/admin/payments' },
      { icon: 'box', toneClass: 'text-terracotta', tileClass: 'bg-terracotta/10 text-terracotta', title: 'adminDash.att.outOfStock', sub: 'adminDash.att.outOfStockSub', count: a?.outOfStockProducts ?? 0, link: '/admin/products' },
    ];
  });

  private kpiCard(label: string, metric: Metric | undefined, icon: AdminIconName, tile: string, money: boolean): KpiCardView {
    const value = metric?.value ?? 0;
    const trend = metric?.trendPercent ?? 0;
    return {
      label,
      icon,
      tile,
      value: money ? formatCompact(value) : formatInt(value),
      unit: money ? "so'm" : undefined,
      trend: { up: trend >= 0, text: `${Math.abs(trend)}%` },
    };
  }

  private load(period: DashboardPeriod): void {
    this.loading.set(true);
    this.api.getDashboard(period).subscribe({
      next: (report) => {
        this.report.set(report);
        this.loading.set(false);
      },
      error: () => {
        this.report.set(null);
        this.loading.set(false);
      },
    });
  }
}

/** 3 800 000 → "3.8M", 380 000 → "380K". */
function formatCompact(value: number): string {
  if (value >= 1_000_000) return trim(value / 1_000_000) + 'M';
  if (value >= 1_000) return trim(value / 1_000) + 'K';
  return String(Math.round(value));
}

function trim(value: number): string {
  return value.toFixed(1).replace(/\.0$/, '');
}

/** 1284 → "1 284". */
function formatInt(value: number): string {
  return Math.round(value).toLocaleString('en-US').replace(/,/g, ' ');
}

/** Vaqt qatoridan ~6 ta teng oraliqli yorliq (grafik ostidagi belgilar). */
function buildLabels(series: RevenuePoint[]): ChartLabel[] {
  const n = series.length;
  if (n === 0) return [];
  if (n <= 6) return series.map((p, i) => ({ at: i, text: p.label }));

  const labels: ChartLabel[] = [];
  const step = Math.floor((n - 1) / 5);
  for (let i = 0; i < n; i += step) labels.push({ at: i, text: series[i].label });
  if (labels[labels.length - 1].at !== n - 1) {
    labels.push({ at: n - 1, text: series[n - 1].label });
  }
  return labels;
}
