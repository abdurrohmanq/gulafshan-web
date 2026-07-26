import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { I18nService } from '@core/i18n/i18n.service';
import { NotificationItem, NotificationService } from '@core/notifications/notification.service';
import { notificationText } from '@core/notifications/notification-text';
import { ClickOutsideDirective } from '@shared/directives/click-outside.directive';
import { TranslatePipe } from '@shared/pipes/translate.pipe';

/** Customer header bildirishnoma qo'ng'irog'i: badge + dropdown + real-time shake. Mustaqil (inline SVG). */
@Component({
  selector: 'ui-notification-bell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe, ClickOutsideDirective],
  templateUrl: './notification-bell.html',
  styles: [`
    @keyframes nb-shake {
      0%, 100% { transform: rotate(0); }
      20% { transform: rotate(-12deg); }
      40% { transform: rotate(10deg); }
      60% { transform: rotate(-6deg); }
      80% { transform: rotate(4deg); }
    }
    .nb-shake { animation: nb-shake 0.6s ease-in-out; transform-origin: top center; }
    @media (prefers-reduced-motion: reduce) { .nb-shake { animation: none; } }
  `],
})
export class UiNotificationBell {
  protected readonly service = inject(NotificationService);
  private readonly i18n = inject(I18nService);

  /**
   * Dropdown panel qaysi chetga tortiladi:
   * `right` (default) — panel o'ng chetga tenglashib chapga ochiladi (o'ng burchakdagi header bell uchun);
   * `left` — panel chap chetga tenglashib o'ngga ochiladi (chap sidebar bell uchun).
   */
  readonly align = input<'left' | 'right'>('right');

  protected readonly open = signal(false);
  protected readonly shake = signal(false);

  constructor() {
    let previous = this.service.unreadCount();
    effect(() => {
      const count = this.service.unreadCount();
      if (count > previous) this.triggerShake();
      previous = count;
    });
  }

  protected toggle(): void {
    this.open.update((v) => !v);
  }

  protected close(): void {
    this.open.set(false);
  }

  /** Joriy tildagi sarlavha/matn (type+data orqali; kalit yo'q bo'lsa backend matni). */
  protected text(item: NotificationItem): { title: string; message: string } {
    return notificationText(this.i18n, item);
  }

  protected onClick(item: NotificationItem): void {
    this.close();
    this.service.onNotificationClick(item);
  }

  protected relativeTime(iso: string): string {
    const diffMs = Date.now() - new Date(iso).getTime();
    const minutes = Math.floor(diffMs / 60_000);
    if (minutes < 1) return this.i18n.t('notif.time.now');
    if (minutes < 60) return this.i18n.t('notif.time.minutes', { n: minutes });
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return this.i18n.t('notif.time.hours', { n: hours });
    return this.i18n.t('notif.time.days', { n: Math.floor(hours / 24) });
  }

  private triggerShake(): void {
    this.shake.set(true);
    setTimeout(() => this.shake.set(false), 600);
  }
}
