import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

type BadgeTone = 'primary' | 'discount' | 'amber' | 'neutral';

const TONES: Record<BadgeTone, string> = {
  primary: 'bg-primary-100 text-primary-700',
  discount: 'bg-terracotta text-neutral-0',
  amber: 'bg-amber/20 text-neutral-900',
  neutral: 'bg-neutral-100 text-neutral-700',
};

/** Kichik status/badge. Foydalanish: `<ui-badge tone="primary">Faol</ui-badge>`. */
@Component({
  selector: 'ui-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content />',
  host: { '[class]': 'classes()' },
})
export class UiBadge {
  readonly tone = input<BadgeTone>('neutral');

  protected readonly classes = computed(
    () =>
      `inline-flex items-center rounded-sm px-2 py-1 text-[12px] font-semibold leading-none ${TONES[this.tone()]}`,
  );
}
