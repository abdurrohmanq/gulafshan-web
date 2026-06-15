import { AdminIconName } from '../ui/admin-icon';

export type AdminRole = 'Admin' | 'SuperAdmin';

export interface AdminNavSection {
  type: 'section';
  label: string;
  /** Faqat SuperAdmin ko'radi. */
  sa?: boolean;
}

export interface AdminNavItem {
  type: 'item';
  key: string;
  icon: AdminIconName;
  label: string;
  badge?: number;
  sa?: boolean;
}

export type AdminNavEntry = AdminNavSection | AdminNavItem;

/** To'liq navigatsiya tuzilmasi (tartib muhim). Dizayn: admin-ui.jsx (NAV). */
export const ADMIN_NAV: readonly AdminNavEntry[] = [
  { type: 'item', key: 'dashboard', icon: 'grid', label: 'Dashboard' },
  { type: 'section', label: 'Savdo' },
  { type: 'item', key: 'orders', icon: 'receipt', label: 'Buyurtmalar', badge: 12 },
  { type: 'item', key: 'payments', icon: 'card', label: "To'lovlar" },
  { type: 'item', key: 'returns', icon: 'ret', label: 'Qaytarishlar', badge: 3 },
  { type: 'section', label: 'Sotuvchilar' },
  { type: 'item', key: 'applications', icon: 'usercheck', label: 'Arizalar', badge: 5 },
  { type: 'item', key: 'sellers', icon: 'store', label: 'Sotuvchilar' },
  { type: 'item', key: 'shops', icon: 'shop', label: "Do'konlar" },
  { type: 'item', key: 'payout', icon: 'wallet', label: "To'lovlar (payout)", badge: 2 },
  { type: 'section', label: 'Katalog' },
  { type: 'item', key: 'products', icon: 'box', label: 'Mahsulotlar' },
  { type: 'item', key: 'categories', icon: 'tree', label: 'Kategoriyalar' },
  { type: 'item', key: 'attributes', icon: 'sliders', label: 'Atributlar' },
  { type: 'section', label: 'Foydalanuvchilar' },
  { type: 'item', key: 'customers', icon: 'users', label: 'Xaridorlar' },
  { type: 'item', key: 'admins', icon: 'shield', label: 'Adminlar', sa: true },
  { type: 'section', label: 'Moderatsiya' },
  { type: 'item', key: 'reviews', icon: 'star', label: 'Sharhlar' },
  { type: 'item', key: 'complaints', icon: 'flag', label: 'Shikoyatlar', badge: 4 },
  { type: 'section', label: 'Tizim', sa: true },
  { type: 'item', key: 'settings', icon: 'gear', label: 'Sozlamalar', sa: true },
  { type: 'item', key: 'commission', icon: 'percent', label: 'Komissiya', sa: true },
  { type: 'item', key: 'audit', icon: 'audit', label: 'Audit log', sa: true },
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
