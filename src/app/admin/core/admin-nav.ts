import { AdminIconName } from '../ui/admin-icon';

export type AdminRole = 'Admin' | 'SuperAdmin';

export interface AdminNavSection {
  type: 'section';
  labelKey: string;
  /** Faqat SuperAdmin ko'radi. */
  sa?: boolean;
}

export interface AdminNavItem {
  type: 'item';
  key: string;
  icon: AdminIconName;
  labelKey: string;
  badge?: number;
  sa?: boolean;
}

export type AdminNavEntry = AdminNavSection | AdminNavItem;

/** To'liq navigatsiya tuzilmasi (tartib muhim). Dizayn: admin-ui.jsx (NAV). */
export const ADMIN_NAV: readonly AdminNavEntry[] = [
  { type: 'item', key: 'dashboard', icon: 'grid', labelKey: 'admin.nav.dashboard' },
  { type: 'section', labelKey: 'admin.section.sales' },
  { type: 'item', key: 'orders', icon: 'receipt', labelKey: 'admin.nav.orders' },
  { type: 'item', key: 'payments', icon: 'card', labelKey: 'admin.nav.payments' },
  { type: 'item', key: 'returns', icon: 'ret', labelKey: 'admin.nav.returns' },
  { type: 'section', labelKey: 'admin.section.sellers' },
  { type: 'item', key: 'applications', icon: 'usercheck', labelKey: 'admin.nav.applications', badge: 5 },
  { type: 'item', key: 'sellers', icon: 'store', labelKey: 'admin.nav.sellers' },
  { type: 'item', key: 'shops', icon: 'shop', labelKey: 'admin.nav.shops' },
  { type: 'item', key: 'payout', icon: 'wallet', labelKey: 'admin.nav.payout' },
  { type: 'section', labelKey: 'admin.section.catalog' },
  { type: 'item', key: 'banners', icon: 'image', labelKey: 'admin.nav.banners' },
  { type: 'item', key: 'products', icon: 'box', labelKey: 'admin.nav.products' },
  { type: 'item', key: 'categories', icon: 'tree', labelKey: 'admin.nav.categories' },
  { type: 'item', key: 'attributes', icon: 'sliders', labelKey: 'admin.nav.attributes' },
  { type: 'section', labelKey: 'admin.section.users' },
  { type: 'item', key: 'customers', icon: 'users', labelKey: 'admin.nav.customers' },
  { type: 'item', key: 'admins', icon: 'shield', labelKey: 'admin.nav.admins', sa: true },
  { type: 'section', labelKey: 'admin.section.moderation' },
  { type: 'item', key: 'reviews', icon: 'star', labelKey: 'admin.nav.reviews' },
  { type: 'item', key: 'complaints', icon: 'flag', labelKey: 'admin.nav.complaints', badge: 4 },
  { type: 'section', labelKey: 'admin.section.system', sa: true },
  { type: 'item', key: 'settings', icon: 'gear', labelKey: 'admin.nav.settings', sa: true },
  { type: 'item', key: 'commission', icon: 'percent', labelKey: 'admin.nav.commission', sa: true },
  { type: 'item', key: 'audit', icon: 'audit', labelKey: 'admin.nav.audit', sa: true },
];

/** SuperAdmin-only route kalitlari (guard uchun). */
export const SUPER_ADMIN_KEYS: readonly string[] = ['admins', 'settings', 'commission', 'audit'];

/**
 * Rolga qarab menyu. Admin uchun SuperAdmin bandlari DOM'da umuman bo'lmaydi.
 * Bo'sh qolgan section sarlavhasi ham olib tashlanadi.
 */
export function navFor(role: AdminRole): AdminNavEntry[] {
  const isSuperAdmin = role === 'SuperAdmin';
  const visible = ADMIN_NAV.filter((entry) => !(entry.sa && !isSuperAdmin));
  return visible.filter((entry, index) => {
    if (entry.type !== 'section') return true;
    const next = visible[index + 1];
    return next?.type === 'item';
  });
}
