import { I18nService } from '@core/i18n/i18n.service';
import { NotificationItem } from './notification.service';

/**
 * Notification matnini joriy tilda render qiladi: `notif.t.{type}.title` / `.body` kalitlari +
 * `data` (JSON) parametrlari. Kalit topilmasa — backend'ning til-neytral fallback matniga qaytadi.
 */
export function notificationText(
  i18n: I18nService,
  item: NotificationItem,
): { title: string; message: string } {
  let params: Record<string, string | number> = {};
  if (item.data) {
    try {
      params = JSON.parse(item.data) as Record<string, string | number>;
    } catch {
      // noto'g'ri JSON — parametrsiz davom etamiz
    }
  }

  const titleKey = `notif.t.${item.type}.title`;
  const bodyKey = `notif.t.${item.type}.body`;
  const title = i18n.t(titleKey, params);
  const message = i18n.t(bodyKey, params);

  return {
    title: title === titleKey ? item.title : title,
    message: message === bodyKey ? item.message : message,
  };
}
