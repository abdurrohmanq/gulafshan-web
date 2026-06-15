import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AdminIcon, AdminIconName } from '../../ui/admin-icon';
import { ADMIN_NAV, AdminNavItem } from '../../core/admin-nav';
import { TranslatePipe } from '@shared/pipes/translate.pipe';

/**
 * Hali ishlab chiqilmagan admin sahifalari uchun joy egasi. Sarlavha/ikonka joriy
 * route kalitidan (ADMIN_NAV) olinadi. Dizayn: admin-ui.jsx (PlaceholderPage).
 */
@Component({
  selector: 'app-admin-placeholder',
  imports: [AdminIcon, TranslatePipe],
  templateUrl: './admin-placeholder.html',
})
export class AdminPlaceholder {
  private readonly route = inject(ActivatedRoute);

  protected readonly labelKey: string;
  protected readonly icon: AdminIconName;

  constructor() {
    const key = this.route.snapshot.url.at(-1)?.path ?? '';
    const item = ADMIN_NAV.find(
      (n): n is AdminNavItem => n.type === 'item' && n.key === key,
    );
    this.labelKey = item?.labelKey ?? 'adminPlaceholder.defaultLabel';
    this.icon = item?.icon ?? 'grid';
  }
}
