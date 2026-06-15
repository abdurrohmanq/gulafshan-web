import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

const SIZE = 184;
const STROKE = 26;
const R = (SIZE - STROKE) / 2;
const CIRC = 2 * Math.PI * R;

/** Kategoriya bo'yicha savdo — donut, segment hover bilan. Dizayn: admin-charts.jsx. */
@Component({
  selector: 'app-category-donut',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col gap-[18px] px-5 py-[18px]">
      <div class="relative mx-auto" [style.width.px]="size" [style.height.px]="size">
        <svg [attr.width]="size" [attr.height]="size" [attr.viewBox]="'0 0 ' + size + ' ' + size" style="transform: rotate(-90deg)">
          <circle [attr.cx]="c" [attr.cy]="c" [attr.r]="r" fill="none" class="stroke-neutral-100" [attr.stroke-width]="stroke" />
          @for (seg of arcs(); track seg.label) {
            <circle [attr.cx]="c" [attr.cy]="c" [attr.r]="r" fill="none"
              [attr.stroke]="seg.color"
              [attr.stroke-width]="active() === $index ? stroke + 4 : stroke"
              [attr.stroke-dasharray]="seg.dash" [attr.stroke-dashoffset]="seg.offset"
              stroke-linecap="butt" class="cursor-pointer transition-[stroke-width] duration-fast"
              (mouseenter)="active.set($index)" (mouseleave)="active.set(null)" />
          }
        </svg>
        <div class="absolute inset-0 flex flex-col items-center justify-center gap-0.5">
          @if (center(); as ctr) {
            <span class="text-[22px] font-bold tabular-nums text-neutral-900">{{ ctr.big }}</span>
            <span class="max-w-[92px] text-center text-[11px] font-medium text-neutral-500">{{ ctr.sub }}</span>
          }
        </div>
      </div>

      <div class="flex flex-col gap-[9px]">
        @for (seg of arcs(); track seg.label) {
          <div class="flex cursor-pointer items-center gap-2.5 transition-opacity duration-fast"
            [style.opacity]="active() === null || active() === $index ? 1 : 0.5"
            (mouseenter)="active.set($index)" (mouseleave)="active.set(null)">
            <span class="h-2.5 w-2.5 flex-shrink-0 rounded-[3px]" [style.background]="seg.color"></span>
            <span class="flex-1 text-[13px] font-medium text-neutral-700">{{ seg.label }}</span>
            <span class="text-[13px] font-semibold tabular-nums text-neutral-900">{{ seg.percent }}%</span>
          </div>
        }
      </div>
    </div>
  `,
})
export class CategoryDonut {
  readonly segments = input.required<readonly DonutSegment[]>();
  readonly total = input.required<string>();

  protected readonly size = SIZE;
  protected readonly stroke = STROKE;
  protected readonly r = R;
  protected readonly c = SIZE / 2;

  protected readonly active = signal<number | null>(null);

  private readonly sum = computed(() => this.segments().reduce((a, s) => a + s.value, 0));

  protected readonly arcs = computed(() => {
    const sum = this.sum();
    let acc = 0;
    return this.segments().map((s) => {
      const frac = s.value / sum;
      const len = frac * CIRC;
      const gap = CIRC - len;
      const offset = -acc * CIRC;
      acc += frac;
      return {
        label: s.label,
        color: s.color,
        percent: Math.round(frac * 100),
        dash: `${len - 2} ${gap + 2}`,
        offset,
      };
    });
  });

  protected readonly center = computed(() => {
    const i = this.active();
    if (i === null) return { big: this.total(), sub: 'jami savdo' };
    const arc = this.arcs()[i];
    return { big: `${arc.percent}%`, sub: arc.label };
  });
}
