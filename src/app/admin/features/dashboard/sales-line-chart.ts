import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';

export interface ChartLabel {
  at: number;
  text: string;
}

const W = 720;
const H = 260;
const PAD_L = 48;
const PAD_R = 18;
const PAD_T = 18;
const PAD_B = 30;
const IW = W - PAD_L - PAD_R;
const IH = H - PAD_T - PAD_B;

function fmt(v: number): string {
  return v >= 1000 ? `${(v / 1000).toFixed(1).replace(/\.0$/, '')}M` : `${Math.round(v)}K`;
}

/** Catmull-Rom → bezier silliq egri chiziq. */
function smooth(points: readonly (readonly [number, number])[]): string {
  if (points.length < 2) return '';
  let d = `M ${points[0][0]} ${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${c1x} ${c1y} ${c2x} ${c2y} ${p2[0]} ${p2[1]}`;
  }
  return d;
}

/** Savdo dinamikasi — silliq area chiziqli grafik, hover tooltip bilan. Dizayn: admin-charts.jsx. */
@Component({
  selector: 'app-sales-line-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="px-3 pb-2 pt-3">
      <svg viewBox="0 0 720 260" width="100%" class="block overflow-visible"
        (mousemove)="onMove($event)" (mouseleave)="onLeave()">
        <defs>
          <linearGradient id="adminSalesArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" style="stop-color:#40916C;stop-opacity:0.22" />
            <stop offset="100%" style="stop-color:#40916C;stop-opacity:0" />
          </linearGradient>
        </defs>

        @for (t of ticks(); track t.y) {
          <line [attr.x1]="padL" [attr.y1]="t.y" [attr.x2]="w - padR" [attr.y2]="t.y"
            class="stroke-neutral-200" stroke-width="1" [attr.stroke-dasharray]="t.first ? '0' : '3 4'" />
          <text [attr.x]="padL - 10" [attr.y]="t.y + 4" text-anchor="end"
            class="fill-neutral-500 text-[11px] font-medium">{{ t.label }}</text>
        }

        <path [attr.d]="areaPath()" fill="url(#adminSalesArea)" />
        <path [attr.d]="linePath()" fill="none" class="stroke-primary-600" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />

        <circle [attr.cx]="peak().x" [attr.cy]="peak().y" r="4" class="fill-primary-700 stroke-neutral-0" stroke-width="2" />

        @for (l of xLabels(); track $index) {
          <text [attr.x]="l.x" [attr.y]="h - 8" text-anchor="middle" class="fill-neutral-500 text-[11px] font-medium">{{ l.text }}</text>
        }

        @if (hover(); as hv) {
          <line [attr.x1]="hv.x" [attr.y1]="padT" [attr.x2]="hv.x" [attr.y2]="padT + ih"
            class="stroke-primary-500" stroke-width="1" stroke-dasharray="3 3" />
          <circle [attr.cx]="hv.x" [attr.cy]="hv.y" r="5" class="fill-primary-600 stroke-neutral-0" stroke-width="2.5" />
          <g [attr.transform]="'translate(' + hv.tx + ',' + (hv.y - 16) + ')'">
            <rect x="-38" y="-22" width="76" height="24" rx="6" class="fill-neutral-900" />
            <text x="0" y="-6" text-anchor="middle" class="fill-neutral-0 text-[12px] font-semibold">{{ hv.label }} so'm</text>
          </g>
        }
      </svg>
    </div>
  `,
})
export class SalesLineChart {
  readonly data = input.required<number[]>();
  readonly labels = input.required<ChartLabel[]>();

  protected readonly w = W;
  protected readonly h = H;
  protected readonly padL = PAD_L;
  protected readonly padR = PAD_R;
  protected readonly padT = PAD_T;
  protected readonly ih = IH;

  private readonly hoverIndex = signal<number | null>(null);

  private readonly scale = computed(() => {
    const d = this.data();
    const max = Math.max(...d);
    const min = Math.min(...d);
    const lo = Math.max(0, min - (max - min) * 0.25);
    const hi = max + (max - min) * 0.18;
    return { max, lo, hi };
  });

  protected readonly points = computed(() =>
    this.data().map((v, i) => [this.xAt(i), this.yAt(v)] as [number, number]),
  );
  protected readonly linePath = computed(() => smooth(this.points()));
  protected readonly areaPath = computed(
    () => `${this.linePath()} L ${this.xAt(this.data().length - 1)} ${PAD_T + IH} L ${this.xAt(0)} ${PAD_T + IH} Z`,
  );

  protected readonly ticks = computed(() => {
    const { lo, hi } = this.scale();
    return Array.from({ length: 5 }, (_, i) => {
      const v = lo + ((hi - lo) * i) / 4;
      return { y: this.yAt(v), label: fmt(v), first: i === 0 };
    });
  });

  protected readonly peak = computed(() => {
    const d = this.data();
    const idx = d.indexOf(this.scale().max);
    return { x: this.xAt(idx), y: this.yAt(this.scale().max) };
  });

  protected readonly xLabels = computed(() =>
    this.labels().map((l) => ({ x: PAD_L + (l.at / (this.data().length - 1)) * IW, text: l.text })),
  );

  protected readonly hover = computed(() => {
    const i = this.hoverIndex();
    if (i === null) return null;
    const x = this.xAt(i);
    const y = this.yAt(this.data()[i]);
    const tx = Math.min(Math.max(x, PAD_L + 38), W - PAD_R - 38);
    return { x, y, tx, label: fmt(this.data()[i]) };
  });

  protected onMove(event: MouseEvent): void {
    const rect = (event.currentTarget as SVGElement).getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * W;
    let nearest = 0;
    let best = Infinity;
    for (let i = 0; i < this.data().length; i++) {
      const dx = Math.abs(this.xAt(i) - px);
      if (dx < best) {
        best = dx;
        nearest = i;
      }
    }
    this.hoverIndex.set(nearest);
  }

  protected onLeave(): void {
    this.hoverIndex.set(null);
  }

  private xAt(i: number): number {
    return PAD_L + (i / (this.data().length - 1)) * IW;
  }

  private yAt(v: number): number {
    const { lo, hi } = this.scale();
    return PAD_T + (1 - (v - lo) / (hi - lo)) * IH;
  }
}
