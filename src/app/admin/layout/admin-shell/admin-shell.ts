import { Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';
import { NotificationService } from '@core/notifications/notification.service';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { ClickOutsideDirective } from '@shared/directives/click-outside.directive';
import { UiLangSwitcher } from '@shared/ui/lang-switcher/lang-switcher';
import { UiLogo } from '@shared/ui/logo/logo';
import { AdminIcon } from '../../ui/admin-icon';
import { NotificationBell } from '../../ui/notification-bell/notification-bell';
import { NotificationToast } from '../../ui/notification-toast/notification-toast';
import { AdminGlobalSearch } from '../../ui/global-search/global-search';
import { AdminNavEntry, navFor } from '../../core/admin-nav';
import { AdminCountsService } from '../../core/admin-counts.service';

const PROFILE_MENU: readonly string[] = ['admin.profile.myProfile', 'admin.nav.settings', 'admin.profile.help'];

/** Admin paneli layout: sidebar (rolga qarab) + topbar + kontent. Dizayn: admin-ui.jsx (AdminShell). */
@Component({
  selector: 'app-admin-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, AdminIcon, NotificationBell, NotificationToast, AdminGlobalSearch, TranslatePipe, UiLangSwitcher, UiLogo, ClickOutsideDirective],
  templateUrl: './admin-shell.html',
})
export class AdminShell {
  protected readonly auth = inject(AuthService);
  private readonly counts = inject(AdminCountsService);
  private readonly notifications = inject(NotificationService);

  protected readonly profileMenu = PROFILE_MENU;
  protected readonly profOpen = signal(false);

  protected readonly roleLabel = computed(() => (this.auth.isSuperAdmin() ? 'SuperAdmin' : 'Admin'));

  /** Navigatsiya — `applications` badge'i jonli (Pending arizalar soni). */
  protected readonly navItems = computed<AdminNavEntry[]>(() => {
    const pending = this.counts.pendingApplications();
    return navFor(this.auth.isSuperAdmin() ? 'SuperAdmin' : 'Admin').map((entry) =>
      entry.type === 'item' && entry.key === 'applications'
        ? { ...entry, badge: pending > 0 ? pending : undefined }
        : entry,
    );
  });

  constructor() {
    this.counts.refreshApplications();

    // Login bo'lsa SignalR ulanadi, logout bo'lsa uziladi (startConnection idempotent).
    effect(() => {
      if (this.auth.isAuthenticated()) void this.notifications.startConnection();
      else void this.notifications.stopConnection();
    });
  }

  protected readonly displayName = computed(
    () => this.auth.currentUser()?.fullName?.trim() || this.auth.currentUser()?.email || 'Admin',
  );
  protected readonly initial = computed(() => this.displayName()[0].toUpperCase());

  protected toggleProf(): void {
    this.profOpen.update((o) => !o);
  }

  protected closeAll(): void {
    this.profOpen.set(false);
  }

  protected logout(): void {
    this.closeAll();
    this.auth.logout();
  }
}
