import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { I18nService } from '@core/i18n/i18n.service';
import { NotificationItem, NotificationService } from '@core/notifications/notification.service';
import { notificationText } from '@core/notifications/notification-text';

/**
 * Ekran burchagida (yuqori-o'ng) real-time toast'lar. Ilova ildizida joylashadi.
 * Bosilsa ActionUrl'ga o'tadi. Avtomatik o'chmaydi — `×` bilan yopiladi (maks. 4 ta).
 */
@Component({
  selector: 'ui-notification-toast',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="pointer-events-none fixed right-5 top-20 z-[100] flex w-[340px] max-w-[calc(100vw-2.5rem)] flex-col gap-2.5">
      @for (t of service.toasts(); track t.id) {
        <div class="nb-toast pointer-events-auto relative overflow-hidden rounded-lg border border-neutral-200 border-l-4 border-l-primary-500 bg-neutral-0 shadow-dropdown">
          <button type="button" (click)="service.onNotificationClick(t)" class="flex w-full gap-3 p-3.5 pr-9 text-left hover:bg-neutral-100">
            <span class="grid h-9 w-9 flex-shrink-0 place-items-center rounded-sm bg-primary-50 text-primary-700">
              <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4 6.5 H16 M4 10 H16 M4 13.5 H12" />
              </svg>
            </span>
            <span class="min-w-0 flex-1">
              <span class="block truncate text-[13.5px] font-semibold text-neutral-900">{{ text(t).title }}</span>
              <span class="mt-0.5 block text-[12.5px] leading-snug text-neutral-500 line-clamp-2">{{ text(t).message }}</span>
            </span>
          </button>
          <button type="button" (click)="service.dismissToast(t.id)" aria-label="X"
            class="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded text-[15px] leading-none text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900">×</button>
        </div>
      }
    </div>
  `,
  styles: [`
    @keyframes nb-toast-in {
      from { opacity: 0; transform: translateX(24px); }
      to { opacity: 1; transform: translateX(0); }
    }
    .nb-toast { animation: nb-toast-in 0.22s ease-out; }
    @media (prefers-reduced-motion: reduce) { .nb-toast { animation: none; } }
  `],
})
export class UiNotificationToast {
  protected readonly service = inject(NotificationService);
  private readonly i18n = inject(I18nService);

  protected text(item: NotificationItem): { title: string; message: string } {
    return notificationText(this.i18n, item);
  }
}
