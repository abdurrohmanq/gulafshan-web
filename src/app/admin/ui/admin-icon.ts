import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type AdminIconName =
  | 'grid' | 'receipt' | 'card' | 'ret' | 'usercheck' | 'store' | 'shop' | 'wallet'
  | 'box' | 'tree' | 'sliders' | 'users' | 'shield' | 'star' | 'flag' | 'gear'
  | 'percent' | 'audit' | 'search' | 'bell' | 'chevron' | 'logout' | 'arrow' | 'image';

/**
 * Admin line-ikonkalar (20×20 grid, stroke=currentColor). Rang ota element `text-*` bilan.
 * Dizayn: admin-ui.jsx (admin_icon).
 */
@Component({
  selector: 'admin-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg [attr.width]="size()" [attr.height]="size()" viewBox="0 0 20 20" fill="none"
      stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      @switch (name()) {
        @case ('grid') { <rect x="3" y="3" width="6" height="6" rx="1.4" /><rect x="11" y="3" width="6" height="6" rx="1.4" /><rect x="3" y="11" width="6" height="6" rx="1.4" /><rect x="11" y="11" width="6" height="6" rx="1.4" /> }
        @case ('receipt') { <path d="M5 2.5 H15 V17.5 L12.7 16 L10 17.5 L7.3 16 L5 17.5 Z" /><path d="M7.5 6.5 H12.5 M7.5 9.5 H12.5 M7.5 12.5 H10.5" /> }
        @case ('card') { <rect x="2.6" y="4.7" width="14.8" height="10.6" rx="2" /><path d="M2.6 8.3 H17.4" /><circle cx="5.4" cy="12" r="1.15" fill="currentColor" stroke="none" /><path d="M8 12 H11" /> }
        @case ('ret') { <path d="M8 5 L4 9 L8 13" /><path d="M4 9 H12.5 A4 4 0 0 1 12.5 17 H9" /> }
        @case ('usercheck') { <circle cx="8" cy="7" r="3" /><path d="M2.8 16.4 C3.4 13.4 5.6 12 8 12 C9 12 9.9 12.2 10.7 12.6" /><path d="M12.8 13.7 L14.3 15.2 L17.3 11.7" /> }
        @case ('store') { <path d="M4 3.6 H16 L17 7.6 H3 Z" /><path d="M4 7.6 V16.4 H16 V7.6" /><path d="M8 16.4 V11.4 H12 V16.4" /> }
        @case ('shop') { <path d="M3.4 6.8 L4.8 3.4 H15.2 L16.6 6.8" /><path d="M3.4 6.8 V16.6 H16.6 V6.8" /><path d="M3.4 6.8 H16.6" /><rect x="6.2" y="9.4" width="3.2" height="3.2" rx="0.6" /> }
        @case ('wallet') { <path d="M3 6 A1.6 1.6 0 0 1 4.6 4.4 H14 V6" /><rect x="3" y="6" width="14" height="10" rx="1.8" /><circle cx="13.4" cy="11" r="1.15" fill="currentColor" stroke="none" /> }
        @case ('box') { <path d="M10 2.5 L17 6 V14 L10 17.5 L3 14 V6 Z" /><path d="M3 6 L10 9.5 L17 6 M10 9.5 V17.5" /> }
        @case ('tree') { <rect x="3.4" y="3.4" width="4.4" height="3.2" rx="0.8" /><rect x="12.4" y="7.8" width="4.2" height="3.2" rx="0.8" /><rect x="12.4" y="13.2" width="4.2" height="3.2" rx="0.8" /><path d="M5.6 6.6 V14.8 M5.6 9.4 H12.4 M5.6 14.8 H12.4" /> }
        @case ('sliders') { <path d="M3.5 6 H16.5 M3.5 10 H16.5 M3.5 14 H16.5" /><circle cx="8" cy="6" r="1.7" fill="#fff" /><circle cx="13" cy="10" r="1.7" fill="#fff" /><circle cx="6" cy="14" r="1.7" fill="#fff" /> }
        @case ('users') { <circle cx="7.6" cy="7" r="2.7" /><path d="M2.8 16 C3.2 13.3 5 12 7.6 12 C8.5 12 9.2 12.1 9.9 12.5" /><circle cx="13.2" cy="8.2" r="2.2" /><path d="M10.9 16 C11.3 13.9 12.4 13 13.9 13 C15.6 13 16.7 14.1 17 16" /> }
        @case ('shield') { <path d="M10 2.6 L16 5.2 V10 C16 14 13 16 10 17.4 C7 16 4 14 4 10 V5.2 Z" /><path d="M7.4 10 L9.3 11.9 L12.8 8" /> }
        @case ('star') { <path d="M10 2.5 L12.3 7.2 L17.5 8 L13.7 11.6 L14.6 16.8 L10 14.3 L5.4 16.8 L6.3 11.6 L2.5 8 L7.7 7.2 Z" /> }
        @case ('flag') { <path d="M5 3 V17.4" /><path d="M5 4 H14.5 L12.2 7.3 L14.5 10.6 H5" /> }
        @case ('gear') { <circle cx="10" cy="10" r="2.6" /><path d="M10 2.6 V4.4 M10 15.6 V17.4 M17.4 10 H15.6 M4.4 10 H2.6 M15.2 4.8 L13.9 6.1 M6.1 13.9 L4.8 15.2 M15.2 15.2 L13.9 13.9 M6.1 6.1 L4.8 4.8" /> }
        @case ('percent') { <path d="M5 15 L15 5" /><circle cx="6.6" cy="6.6" r="2" /><circle cx="13.4" cy="13.4" r="2" /> }
        @case ('audit') { <path d="M4.5 5.6 L5.6 6.7 L7.6 4.7" /><path d="M9.6 5.7 H15.6" /><path d="M4.5 9.9 L5.6 11 L7.6 9" /><path d="M9.6 10 H15.6" /><path d="M4.5 14.2 L5.6 15.3 L7.6 13.3" /><path d="M9.6 14.3 H15.6" /> }
        @case ('search') { <circle cx="8.6" cy="8.6" r="5" /><path d="M12.4 12.4 L16.5 16.5" /> }
        @case ('bell') { <path d="M10 3 A4.6 4.6 0 0 0 5.4 7.6 C5.4 12 3.8 13 3.8 13 H16.2 S14.6 12 14.6 7.6 A4.6 4.6 0 0 0 10 3 Z" /><path d="M8.3 15.6 A1.8 1.8 0 0 0 11.7 15.6" /> }
        @case ('chevron') { <path d="M5.5 8 L10 12.5 L14.5 8" /> }
        @case ('image') { <rect x="3" y="4" width="14" height="12" rx="2" /><path d="M3 13 L7.5 9.5 L11 12 L13.5 10 L17 13" /><circle cx="7" cy="8" r="1.3" fill="currentColor" stroke="none" /> }
        @case ('logout') { <path d="M8 4.5 H4.5 V15.5 H8" /><path d="M11.5 6.5 L15 10 L11.5 13.5 M15 10 H7.5" /> }
        @case ('arrow') { <path d="M5 10 H14 M10.5 6 L14.5 10 L10.5 14" /> }
      }
    </svg>
  `,
})
export class AdminIcon {
  readonly name = input.required<AdminIconName>();
  readonly size = input(19);
}
