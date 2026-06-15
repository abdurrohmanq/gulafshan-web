import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AdminIcon, AdminIconName } from '../../ui/admin-icon';
import { ADMIN_NAV, AdminNavItem } from '../../core/admin-nav';

/**
 * Hali ishlab chiqilmagan admin sahifalari uchun joy egasi. Sarlavha/ikonka joriy
 * route kalitidan (ADMIN_NAV) olinadi. Dizayn: admin-ui.jsx (PlaceholderPage).
 */
@Component({
  selector: 'app-admin-placeholder',
  imports: [AdminIcon],
  templateUrl: './admin-placeholder.html',
})
export class AdminPlaceholder {
  private readonly route = inject(ActivatedRoute);

  protected readonly label: string;
  protected readonly icon: AdminIconName;

  constructor() {
    const key = this.route.snapshot.url.at(-1)?.path ?? '';
    const item = ADMIN_NAV.find(
      (n): n is AdminNavItem => n.type === 'item' && n.key === key,
    );
    this.label = item?.label ?? 'Sahifa';
    this.icon = item?.icon ?? 'grid';
  }
}
