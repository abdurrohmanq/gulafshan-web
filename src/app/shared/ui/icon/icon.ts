import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type IconName =
  | 'drop'
  | 'sun'
  | 'cart'
  | 'heart'
  | 'search'
  | 'chevron-down'
  | 'close'
  | 'plus'
  | 'minus'
  | 'check'
  | 'trash'
  | 'user'
  | 'pencil'
  | 'image'
  | 'globe'
  | 'layers'
  | 'arrow-left'
  | 'x'
  | 'thermometer'
  | 'shield-check'
  | 'chat-bubble';

/**
 * SVG ikonka registri. Rang `currentColor` — ota element `text-{color}` bilan boshqaradi.
 * Dizayn manbasi: design_handoff/product-card.jsx, shared-ui.jsx.
 */
@Component({
  selector: 'ui-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg
      [attr.width]="size()"
      [attr.height]="size()"
      [attr.viewBox]="viewBox()"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true">
      @switch (name()) {
        @case ('drop') {
          <path d="M8 2 C8 2 12.5 7.2 12.5 10.2 A4.5 4.5 0 0 1 3.5 10.2 C3.5 7.2 8 2 8 2 Z" />
        }
        @case ('sun') {
          <circle cx="8" cy="8" r="3" />
          <path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1" />
        }
        @case ('cart') {
          <path d="M2 2.5h1.8l1.5 9h8.2l1.6-6.5H5" />
          <circle cx="6.6" cy="14.8" r="1.3" fill="currentColor" stroke="none" />
          <circle cx="12.4" cy="14.8" r="1.3" fill="currentColor" stroke="none" />
        }
        @case ('heart') {
          <path
            d="M9 15.5 C5 12.5 2 9.8 2 6.8 A3.4 3.4 0 0 1 9 5.2 A3.4 3.4 0 0 1 16 6.8 C16 9.8 13 12.5 9 15.5 Z"
            [attr.fill]="filled() ? 'currentColor' : 'none'" />
        }
        @case ('search') {
          <circle cx="7" cy="7" r="4.5" />
          <path d="M10.5 10.5 L14 14" />
        }
        @case ('chevron-down') {
          <path d="M4 6 L8 10.5 L12 6" />
        }
        @case ('close') {
          <path d="M4 4 L12 12 M12 4 L4 12" />
        }
        @case ('plus') {
          <path d="M8 3 V13 M3 8 H13" />
        }
        @case ('minus') {
          <path d="M3 8 H13" />
        }
        @case ('check') {
          <path d="M3.5 8.5 L6.5 11.5 L12.5 5" />
        }
        @case ('trash') {
          <path d="M3 4.5 H13 M6.5 4.5 V3.2 A0.7 0.7 0 0 1 7.2 2.5 H8.8 A0.7 0.7 0 0 1 9.5 3.2 V4.5 M4.5 4.5 L5 13 A0.8 0.8 0 0 0 5.8 13.7 H10.2 A0.8 0.8 0 0 0 11 13 L11.5 4.5" />
        }
        @case ('user') {
          <circle cx="8" cy="5.5" r="2.6" />
          <path d="M3.2 13.5 C3.6 10.8 5.6 9.5 8 9.5 C10.4 9.5 12.4 10.8 12.8 13.5" />
        }
        @case ('pencil') {
          <path d="M10.5 2.8 L13.2 5.5 L6 12.7 L3 13.5 L3.8 10.5 Z" />
        }
        @case ('image') {
          <rect x="2.5" y="3.5" width="11" height="9" rx="1.5" />
          <circle cx="6" cy="6.5" r="1" />
          <path d="M3 11 L6.5 8 L9 10 L11 8.5 L13 10.5" />
        }
        @case ('globe') {
          <circle cx="8" cy="8" r="6.2" />
          <path d="M1.8 8 H14.2 M8 1.8 C5.6 4 5.6 12 8 14.2 C10.4 12 10.4 4 8 1.8 Z" />
        }
        @case ('layers') {
          <path d="M2 10.5 L8 13 L14 10.5 M2 7 L8 9.5 L14 7 M2 3.5 L8 6 L14 3.5" />
        }
        @case ('arrow-left') {
          <path d="M10.5 3 L5 8 L10.5 13 M5 8 H14" />
        }
        @case ('x') {
          <path d="M4 4 L12 12 M12 4 L4 12" />
        }
        @case ('thermometer') {
          <path d="M9.5 2.5 A1.3 1.3 0 0 1 12.1 2.5 V9.4 A3.1 3.1 0 1 1 9.5 9.4 Z" />
          <circle cx="10.8" cy="11.5" r="1.1" fill="currentColor" stroke="none" />
          <path d="M10.8 10.2 V6.5" />
        }
        @case ('shield-check') {
          <path d="M8 1.8 L13.2 4 V8 C13.2 11 10.9 13.3 8 14.2 C5.1 13.3 2.8 11 2.8 8 V4 Z" />
          <path d="M5.5 8 L7 9.5 L10.5 6" stroke-width="1.8" />
        }
        @case ('chat-bubble') {
          <path d="M2.5 3 H13.5 A1 1 0 0 1 14.5 4 V9.5 A1 1 0 0 1 13.5 10.5 H8 L5 13 V10.5 H2.5 A1 1 0 0 1 1.5 9.5 V4 A1 1 0 0 1 2.5 3 Z" />
        }
      }
    </svg>
  `,
})
export class UiIcon {
  readonly name = input.required<IconName>();
  readonly size = input(16);
  readonly filled = input(false);

  protected readonly viewBox = computed(() =>
    this.name() === 'cart' || this.name() === 'heart' ? '0 0 18 18' : '0 0 16 16',
  );
}
