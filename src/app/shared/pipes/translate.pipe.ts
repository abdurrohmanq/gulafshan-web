import { Pipe, PipeTransform, inject } from '@angular/core';
import { I18nService } from '@core/i18n/i18n.service';

/**
 * `{{ 'header.cart' | translate }}` yoki params bilan `{{ 'x.y' | translate: { name: n } }}`.
 * `pure: false` — til signali o'zgarganda qayta hisoblanadi (transform ichida signal o'qiladi).
 */
@Pipe({ name: 'translate', pure: false })
export class TranslatePipe implements PipeTransform {
  private readonly i18n = inject(I18nService);

  transform(key: string, params?: Record<string, string | number>): string {
    return this.i18n.t(key, params);
  }
}
