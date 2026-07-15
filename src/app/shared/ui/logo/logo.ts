import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Belgi rang varianti: to'liq (yashil+amber), oq (to'q fon), mono (bir rang). */
export type LogoVariant = 'full' | 'white' | 'mono';

interface MarkColors {
  s: string;
  l: string;
  d: string;
}

const VARIANT_COLORS: Record<LogoVariant, MarkColors> = {
  full: { s: '#1B4332', l: '#40916C', d: '#E9C46A' },
  white: { s: '#FFFFFF', l: '#FFFFFF', d: '#E9C46A' },
  mono: { s: '#1B4332', l: '#1B4332', d: '#1B4332' },
};

/**
 * Gulafshan brend logotipi — «G-g'uncha» monogramma belgisi + «Gulafshan» so'z belgisi (Prata).
 * Geometriya dizayn-handoff'dagi `gulafshan-mark.svg` bilan piksel-aniq. Ranglar 3 variant:
 * full (oq/krem fon) · white (to'q yashil fon) · mono (print/past kontrast).
 */
@Component({
  selector: 'ui-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="inline-flex select-none items-center gap-2.5">
      <svg
        [attr.width]="size()"
        [attr.height]="size()"
        viewBox="0 0 64 64"
        fill="none"
        class="block shrink-0"
        aria-hidden="true">
        <path
          fill="none"
          [attr.stroke]="colors().s"
          stroke-width="6.4"
          stroke-linecap="round"
          d="M 45.5 12.5 C 39.5 8.2, 30 7.4, 23 10.8 C 13 15.6, 7.8 27, 11.4 38 C 14.8 48.6, 25.5 55.6, 36 54 C 44.6 52.7, 51.8 46.6, 54 38.6 C 54.5 36.8, 54.7 35.3, 54.6 34 C 49.5 33.6, 44 33.6, 39.8 33.9 C 34.8 34.2, 32.2 30.8, 33.4 27 C 34.6 23.2, 39.4 21.8, 42.6 24.6" />
        <path
          [attr.fill]="colors().l"
          d="M 13.2 47.5 C 8.4 49.8, 5.4 54.2, 4.8 60 C 10.6 59.4, 14.9 55.8, 16.4 50.4 C 15.4 49.2, 14.3 48.2, 13.2 47.5 Z" />
        <circle cx="38.6" cy="28.4" r="3.4" [attr.fill]="colors().d" />
      </svg>

      @if (wordmark()) {
        <span
          class="font-logo font-normal leading-none tracking-[0.01em]"
          [class]="textClass()"
          [style.color]="variant() === 'white' ? '#FFFFFF' : '#1B4332'">
          Gulafshan
        </span>
      }
    </span>
  `,
})
export class UiLogo {
  /** Belgi (monogramma) o'lchami, px. Desktop header: 30, mobil: 26, footer: 18. */
  readonly size = input(30);
  /** So'z belgisi ("Gulafshan") ko'rsatilsinmi. */
  readonly wordmark = input(true);
  /** Rang varianti. */
  readonly variant = input<LogoVariant>('full');
  /** So'z belgisi matn o'lchami klassi (Tailwind), masalan `text-2xl`. */
  readonly textClass = input('text-2xl');

  protected readonly colors = computed(() => VARIANT_COLORS[this.variant()]);
}
