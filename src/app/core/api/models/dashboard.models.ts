// Dashboard hisoboti kontraktlari (Gulafshan.API → Reports/Dashboard).

export type DashboardPeriod = 'Today' | 'Week' | 'Month' | 'Year';

export interface Metric {
  value: number;
  previousValue: number;
  trendPercent: number;
}

export interface RevenuePoint {
  label: string;
  value: number;
}

export interface CategoryShare {
  categoryId: string;
  /** Joriy tilga localized nom (backend GetLocalizedName). */
  name: string;
  revenue: number;
  sharePercent: number;
}

export interface DashboardAttention {
  pendingApplications: number;
  pendingPayments: number;
  outOfStockProducts: number;
}

/** `GET /reports/dashboard?period=` (DashboardReportModel). */
export interface DashboardReport {
  generatedAtUtc: string;
  kpis: {
    revenue: Metric;
    orders: Metric;
    newSellers: Metric;
    commission: Metric;
  };
  revenueTotal: number;
  revenueSeries: RevenuePoint[];
  topCategories: CategoryShare[];
  attention: DashboardAttention;
}
