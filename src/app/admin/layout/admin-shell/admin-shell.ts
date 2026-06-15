import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';
import { AdminIcon, AdminIconName } from '../../ui/admin-icon';
import { AdminNavEntry, navFor } from '../../core/admin-nav';
import { AdminCountsService } from '../../core/admin-counts.service';

interface AdminNotif {
  icon: AdminIconName;
  tone: 'terracotta' | 'amber';
  title: string;
  text: string;
  time: string;
}

const NOTIFS: readonly AdminNotif[] = [
  { icon: 'usercheck', tone: 'terracotta', title: 'Yangi sotuvchi arizasi', text: 'Aziz Karimov — "Toshkent Gullari"', time: '5 daq' },
  { icon: 'flag', tone: 'terracotta', title: 'Yangi shikoyat', text: 'Mahsulot ustidan — #GF-10477', time: '22 daq' },
  { icon: 'wallet', tone: 'amber', title: "Payout so'rovi", text: '"Green House" — 1.8M so\'m', time: '1 soat' },
  { icon: 'usercheck', tone: 'terracotta', title: 'Yangi sotuvchi arizasi', text: 'Dilnoza Rasulova — "Flora Shop"', time: '2 soat' },
];

/** Admin paneli layout: sidebar (rolga qarab) + topbar + kontent. Dizayn: admin-ui.jsx (AdminShell). */
@Component({
  selector: 'app-admin-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, AdminIcon],
  templateUrl: './admin-shell.html',
})
export class AdminShell {
  protected readonly auth = inject(AuthService);
  private readonly counts = inject(AdminCountsService);

  protected readonly notifs = NOTIFS;
  protected readonly notifOpen = signal(false);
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
  }

  protected readonly displayName = computed(
    () => this.auth.currentUser()?.fullName?.trim() || this.auth.currentUser()?.email || 'Admin',
  );
  protected readonly initial = computed(() => this.displayName()[0].toUpperCase());

  protected toggleNotif(): void {
    this.notifOpen.update((o) => !o);
    this.profOpen.set(false);
  }

  protected toggleProf(): void {
    this.profOpen.update((o) => !o);
    this.notifOpen.set(false);
  }

  protected closeAll(): void {
    this.notifOpen.set(false);
    this.profOpen.set(false);
  }

  protected logout(): void {
    this.closeAll();
    this.auth.logout();
  }
}
