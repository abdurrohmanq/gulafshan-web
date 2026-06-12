import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { UiIcon } from '../icon/icon';

/**
 * Wizard qadamlari. `horizontal` (desktop) — nuqtalar + chiziq + label;
 * `minimal` (mobil) — "N-qadam / jami" + progress bar. Dizayn: seller-wizard-ui.jsx (Stepper).
 */
@Component({
  selector: 'ui-stepper',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiIcon],
  template: `
    @if (variant() === 'minimal') {
      <div class="flex flex-col gap-2.5">
        <div class="flex items-baseline justify-between">
          <span class="text-small font-semibold text-primary-700">
            {{ current() + 1 }}-qadam <span class="font-normal text-neutral-500">/ {{ steps().length }}</span>
          </span>
          <span class="text-small font-medium text-neutral-900">{{ steps()[current()] }}</span>
        </div>
        <div class="h-1.5 overflow-hidden rounded-full bg-neutral-200">
          <div class="h-full rounded-full bg-primary-600 transition-all duration-base" [style.width.%]="percent()"></div>
        </div>
      </div>
    } @else {
      <div class="flex items-start">
        @for (step of steps(); track step; let i = $index; let last = $last) {
          <div class="flex w-24 flex-shrink-0 flex-col items-center gap-2">
            <span
              class="grid h-[30px] w-[30px] place-items-center rounded-full text-[13px] font-semibold transition-all duration-base"
              [class]="dotClass(i)">
              @if (i < current()) {
                <ui-icon name="check" [size]="15" />
              } @else {
                {{ i + 1 }}
              }
            </span>
            <span
              class="text-center text-[12px] leading-snug"
              [class.font-semibold]="i === current()"
              [class.text-primary-700]="i === current()"
              [class.text-neutral-700]="i < current()"
              [class.text-neutral-500]="i > current()">
              {{ step }}
            </span>
          </div>
          @if (!last) {
            <span
              class="mt-3.5 h-0.5 flex-1 rounded"
              [class.bg-primary-500]="i < current()"
              [class.bg-neutral-200]="i >= current()"></span>
          }
        }
      </div>
    }
  `,
})
export class UiStepper {
  readonly steps = input.required<string[]>();
  readonly current = input.required<number>();
  readonly variant = input<'horizontal' | 'minimal'>('horizontal');

  protected readonly percent = computed(() => ((this.current() + 1) / this.steps().length) * 100);

  protected dotClass(index: number): string {
    if (index < this.current()) return 'bg-primary-600 text-neutral-0';
    if (index === this.current()) return 'bg-primary-700 text-neutral-0 ring-4 ring-primary-100';
    return 'border border-neutral-200 bg-neutral-0 text-neutral-500';
  }
}
