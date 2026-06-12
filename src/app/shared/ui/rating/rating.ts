import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Ixcham reyting: bitta "bloom" (gul) + raqam + (sharhlar soni).
 * Dizayn: design_handoff/product-card.jsx (Stars/Bloom) — gulbarglar amber.
 */
@Component({
  selector: 'ui-rating',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="inline-flex items-center gap-1.5 text-small text-neutral-700">
      <svg [attr.width]="size()" [attr.height]="size()" viewBox="0 0 16 16" aria-hidden="true">
        @for (angle of petals; track angle) {
          <ellipse cx="8" cy="4.2" rx="2.25" ry="3.1" fill="#E9C46A" [attr.transform]="'rotate(' + angle + ' 8 8)'" />
        }
        <circle cx="8" cy="8" r="1.85" fill="#FFFFFF" />
      </svg>
      <span class="font-medium">{{ rating().toFixed(1) }}</span>
      @if (count() != null) {
        <span class="text-neutral-500">({{ count() }})</span>
      }
    </span>
  `,
})
export class UiRating {
  readonly rating = input.required<number>();
  readonly count = input<number | null>(null);
  readonly size = input(14);

  protected readonly petals = [0, 72, 144, 216, 288];
}
