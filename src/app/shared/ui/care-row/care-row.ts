import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { UiIcon } from '../icon/icon';
import { TranslatePipe } from '../../pipes/translate.pipe';

/**
 * Mahsulot kartochkasidagi parvarish mini-ikonkalari: sug'orish, yorug'lik, qiyinlik.
 * Ikonkalar sage rangli; faqat berilgan maydonlar ko'rsatiladi.
 * Dizayn: design_handoff/product-card.jsx (CareRow).
 */
@Component({
  selector: 'ui-care-row',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiIcon, TranslatePipe],
  template: `
    <div class="flex items-center gap-3 text-[11px] text-neutral-500">
      @if (water()) {
        <span class="inline-flex items-center gap-1" [title]="('careRow.water' | translate) + ': ' + water()">
          <span class="text-sage"><ui-icon name="drop" [size]="13" /></span>
          {{ water() }}
        </span>
      }
      @if (sun()) {
        <span class="inline-flex items-center gap-1" [title]="('careRow.sun' | translate) + ': ' + sun()">
          <span class="text-sage"><ui-icon name="sun" [size]="13" /></span>
          {{ sun() }}
        </span>
      }
      @if (difficultyLevel()) {
        <span class="inline-flex items-center" [title]="'careRow.difficulty' | translate">
          <svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true">
            @for (bar of bars; track bar.x) {
              <rect
                [attr.x]="bar.x" [attr.y]="bar.y" width="2.6" [attr.height]="bar.h" rx="1"
                stroke="#95A985" stroke-width="1.1"
                [attr.fill]="difficultyLevel()! >= bar.level ? '#95A985' : 'none'" />
            }
          </svg>
        </span>
      }
    </div>
  `,
})
export class UiCareRow {
  readonly water = input<string | null>(null);
  readonly sun = input<string | null>(null);
  /** 1 = oson, 2 = o'rta, 3 = qiyin. */
  readonly difficultyLevel = input<number | null>(null);

  protected readonly bars = [
    { level: 1, x: 2.5, y: 9, h: 4.5 },
    { level: 2, x: 6.7, y: 6.5, h: 7 },
    { level: 3, x: 10.9, y: 4, h: 9.5 },
  ];
}
