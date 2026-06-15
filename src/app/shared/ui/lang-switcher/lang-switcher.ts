import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { I18nService, Lang } from '@core/i18n/i18n.service';
import { UiIcon } from '@shared/ui/icon/icon';
import { TranslatePipe } from '@shared/pipes/translate.pipe';

/** Tepadagi til tanlash tugmasi: globus + joriy til, ochilganda 3 til ro'yxati. */
@Component({
  selector: 'ui-lang-switcher',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiIcon, TranslatePipe],
  template: `
    <div class="relative">
      <button
        type="button"
        (click)="toggle()"
        [attr.aria-label]="'common.language' | translate"
        class="flex items-center gap-1.5 rounded-full px-2.5 py-2 text-small font-medium text-neutral-700 transition-colors duration-fast hover:bg-neutral-100 hover:text-primary-700">
        <ui-icon name="globe" [size]="18" />
        <span class="tabular-nums">{{ current().short }}</span>
        <ui-icon name="chevron-down" [size]="14" />
      </button>

      @if (open()) {
        <button
          type="button"
          tabindex="-1"
          aria-hidden="true"
          class="fixed inset-0 z-40 cursor-default"
          (click)="close()"></button>

        <div
          class="absolute right-0 top-12 z-50 w-40 overflow-hidden rounded-lg border border-neutral-200 bg-neutral-0 py-1.5 shadow-dropdown">
          @for (lang of i18n.languages; track lang.code) {
            <button
              type="button"
              (click)="select(lang.code)"
              class="flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left text-small font-medium transition-colors duration-fast hover:bg-neutral-100"
              [class.text-primary-700]="lang.code === i18n.lang()"
              [class.text-neutral-700]="lang.code !== i18n.lang()">
              <span>{{ lang.label }}</span>
              @if (lang.code === i18n.lang()) {
                <ui-icon name="check" [size]="16" />
              }
            </button>
          }
        </div>
      }
    </div>
  `,
})
export class UiLangSwitcher {
  protected readonly i18n = inject(I18nService);
  protected readonly open = signal(false);

  protected current(): { short: string } {
    return this.i18n.languages.find((l) => l.code === this.i18n.lang()) ?? this.i18n.languages[0];
  }

  protected toggle(): void {
    this.open.update((v) => !v);
  }

  protected close(): void {
    this.open.set(false);
  }

  protected select(lang: Lang): void {
    this.close();
    void this.i18n.use(lang);
  }
}
