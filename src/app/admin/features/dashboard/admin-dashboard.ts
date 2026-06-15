import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminIcon, AdminIconName } from '../../ui/admin-icon';
import { CategoryDonut, DonutSegment } from './category-donut';
import { ChartLabel, SalesLineChart } from './sales-line-chart';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { I18nService } from '@core/i18n/i18n.service';

type Period = 'Bugun' | 'Hafta' | 'Oy' | 'Yil';

interface Kpi {
  value: string;
  unit?: string;
  trend: { up: boolean; text: string };
}

interface PeriodData {
  kpis: { sales: Kpi; orders: Kpi; sellers: Kpi; commission: Kpi };
  total: string;
  line: number[];
  labels: ChartLabel[];
}

const PERIODS: readonly Period[] = ['Bugun', 'Hafta', 'Oy', 'Yil'];

const PERIOD_DATA: Record<Period, PeriodData> = {
  Bugun: {
    kpis: {
      sales: { value: '3.8M', unit: "so'm", trend: { up: true, text: '6%' } },
      orders: { value: '142', trend: { up: true, text: '9%' } },
      sellers: { value: '4', trend: { up: true, text: '+1' } },
      commission: { value: '380K', unit: "so'm", trend: { up: true, text: '6%' } },
    },
    total: '3.8M',
    line: [110, 95, 70, 60, 130, 240, 310, 280, 360, 420, 390, 300],
    labels: [{ at: 0, text: '00:00' }, { at: 3, text: '06:00' }, { at: 6, text: '12:00' }, { at: 9, text: '18:00' }, { at: 11, text: '23:00' }],
  },
  Hafta: {
    kpis: {
      sales: { value: '10.6M', unit: "so'm", trend: { up: true, text: '11%' } },
      orders: { value: '312', trend: { up: true, text: '8%' } },
      sellers: { value: '9', trend: { up: true, text: '+3' } },
      commission: { value: '1.05M', unit: "so'm", trend: { up: true, text: '11%' } },
    },
    total: '10.6M',
    line: [1180, 1320, 1240, 1510, 1690, 1880, 1620],
    labels: [{ at: 0, text: 'Du' }, { at: 1, text: 'Se' }, { at: 2, text: 'Ch' }, { at: 3, text: 'Pa' }, { at: 4, text: 'Ju' }, { at: 5, text: 'Sh' }, { at: 6, text: 'Ya' }],
  },
  Oy: {
    kpis: {
      sales: { value: '45.2M', unit: "so'm", trend: { up: true, text: '18%' } },
      orders: { value: '1 284', trend: { up: true, text: '12%' } },
      sellers: { value: '23', trend: { up: true, text: '+5' } },
      commission: { value: '4.5M', unit: "so'm", trend: { up: true, text: '18%' } },
    },
    total: '45.2M',
    line: [980, 1120, 1040, 1210, 1180, 1350, 1280, 1190, 1320, 1450, 1380, 1290, 1410, 1520, 1480, 1560, 1490, 1620, 1580, 1510, 1640, 1720, 1680, 1600, 1750, 1830, 1780, 1690, 1860, 1920],
    labels: [{ at: 0, text: '1' }, { at: 7, text: '8' }, { at: 14, text: '15' }, { at: 21, text: '22' }, { at: 29, text: '30' }],
  },
  Yil: {
    kpis: {
      sales: { value: '512M', unit: "so'm", trend: { up: true, text: '24%' } },
      orders: { value: '15 480', trend: { up: true, text: '21%' } },
      sellers: { value: '214', trend: { up: true, text: '+38' } },
      commission: { value: '51M', unit: "so'm", trend: { up: true, text: '24%' } },
    },
    total: '512M',
    line: [24000, 26500, 31000, 29000, 35000, 42000, 46000, 44000, 51000, 48000, 55000, 61000],
    labels: [{ at: 0, text: 'Yan' }, { at: 2, text: 'Mar' }, { at: 4, text: 'May' }, { at: 6, text: 'Iyl' }, { at: 8, text: 'Sen' }, { at: 10, text: 'Noy' }, { at: 11, text: 'Dek' }],
  },
};

interface SegmentSeed {
  labelKey: string;
  value: number;
  color: string;
}

const CATEGORY_SEGMENTS: readonly SegmentSeed[] = [
  { labelKey: 'adminDash.seg.indoor', value: 38, color: '#1B4332' },
  { labelKey: 'adminDash.seg.flowering', value: 26, color: '#40916C' },
  { labelKey: 'adminDash.seg.succulents', value: 16, color: '#95A985' },
  { labelKey: 'adminDash.seg.trees', value: 12, color: '#E9C46A' },
  { labelKey: 'adminDash.seg.accessories', value: 8, color: '#4A7BA6' },
];

const PERIOD_KEYS: Record<Period, string> = {
  Bugun: 'adminDash.period.today',
  Hafta: 'adminDash.period.week',
  Oy: 'adminDash.period.month',
  Yil: 'adminDash.period.year',
};

const SUBTITLE_KEYS: Record<Period, string> = {
  Bugun: 'adminDash.subtitle.today',
  Hafta: 'adminDash.subtitle.week',
  Oy: 'adminDash.subtitle.month',
  Yil: 'adminDash.subtitle.year',
};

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

interface ActivityView {
  dot: string;
  lead: string;
  rest: string;
  meta: string;
  time: string;
}

const ATTENTION: readonly AttentionView[] = [
  { icon: 'usercheck', toneClass: 'text-terracotta', tileClass: 'bg-terracotta/10 text-terracotta', title: 'adminDash.att.applications', sub: 'adminDash.att.applicationsSub', count: 5, link: '/admin/applications' },
  { icon: 'flag', toneClass: 'text-terracotta', tileClass: 'bg-terracotta/10 text-terracotta', title: 'adminDash.att.complaints', sub: 'adminDash.att.complaintsSub', count: 4, link: '/admin/complaints' },
  { icon: 'wallet', toneClass: 'text-[#A9802F]', tileClass: 'bg-[#FBF3DF] text-[#A9802F]', title: 'adminDash.att.payout', sub: 'adminDash.att.payoutSub', count: 2, link: '/admin/payout' },
];

const ACTIVITY: readonly ActivityView[] = [
  { dot: '#C8553D', lead: 'Aziz Karimov', rest: 'yangi sotuvchi arizasini yubordi', meta: 'Do\'kon: "Toshkent Gullari"', time: '14:30' },
  { dot: '#40916C', lead: '#GF-10482', rest: 'buyurtma yetkazildi', meta: "2 ta mahsulot · 340 000 so'm", time: '13:58' },
  { dot: '#E9C46A', lead: '"Green House"', rest: "payout so'rovi yubordi", meta: "1.8M so'm · 1–7 iyun davri", time: '13:12' },
  { dot: '#4A7BA6', lead: 'Dilnoza Rasulova', rest: 'mahsulotga sharh qoldirdi', meta: '★ 5.0 · Spatifillum', time: '12:40' },
  { dot: '#C8553D', lead: '#GF-10479', rest: 'bekor qilindi', meta: 'Xaridor tomonidan · qaytarish boshlandi', time: '11:25' },
  { dot: '#8A8A8A', lead: '"Flora Shop"', rest: "do'koni to'xtatildi", meta: 'Admin: Sardor Aliyev', time: '10:50' },
];

/** Admin boshqaruv paneli: KPI + grafiklar + diqqat + faollik. Dizayn: admin-dashboard.jsx. */
@Component({
  selector: 'app-admin-dashboard',
  imports: [RouterLink, AdminIcon, SalesLineChart, CategoryDonut, TranslatePipe],
  templateUrl: './admin-dashboard.html',
})
export class AdminDashboard {
  private readonly i18n = inject(I18nService);

  protected readonly periods = PERIODS;
  protected readonly attention = ATTENTION;
  protected readonly activity = ACTIVITY;
  protected readonly today = '14 iyun 2026, juma';

  protected readonly period = signal<Period>('Oy');
  protected readonly periodOpen = signal(false);

  protected readonly data = computed(() => PERIOD_DATA[this.period()]);

  /** Donut segment nomlari joriy tilda. */
  protected readonly segments = computed<DonutSegment[]>(() =>
    CATEGORY_SEGMENTS.map((s) => ({ label: this.i18n.t(s.labelKey), value: s.value, color: s.color })),
  );

  protected readonly chartSubtitleKey = computed(() => SUBTITLE_KEYS[this.period()]);

  protected periodKey(period: Period): string {
    return PERIOD_KEYS[period];
  }

  protected readonly kpis = computed<KpiCardView[]>(() => {
    const k = this.data().kpis;
    return [
      { label: 'adminDash.kpi.sales', value: k.sales.value, unit: k.sales.unit, trend: k.sales.trend, icon: 'receipt', tile: 'bg-primary-100 text-primary-700' },
      { label: 'adminDash.kpi.orders', value: k.orders.value, trend: k.orders.trend, icon: 'box', tile: 'bg-[#E7EEF6] text-info' },
      { label: 'adminDash.kpi.sellers', value: k.sellers.value, trend: k.sellers.trend, icon: 'store', tile: 'bg-[#EEF1E9] text-[#5E7048]' },
      { label: 'adminDash.kpi.commission', value: k.commission.value, unit: k.commission.unit, trend: k.commission.trend, icon: 'percent', tile: 'bg-[#FBF3DF] text-[#A9802F]' },
    ];
  });

  protected selectPeriod(period: Period): void {
    this.period.set(period);
    this.periodOpen.set(false);
  }
}
