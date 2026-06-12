import { booleanAttribute, ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Forma maydoni o'rovi: label (required *), hint/error. Ichida native input/select/textarea
 * `.field-input` klassi bilan. Dizayn: seller-wizard-ui.jsx (Field).
 */
@Component({
  selector: 'ui-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col gap-1.5">
      @if (label()) {
        <span class="text-small font-medium text-neutral-700">
          {{ label() }}@if (required()) {<span class="text-terracotta"> *</span>}
        </span>
      }
      <ng-content />
      @if (error()) {
        <span class="text-[12px] leading-snug text-terracotta">{{ error() }}</span>
      } @else if (hint()) {
        <span class="text-[12px] leading-snug text-neutral-500">{{ hint() }}</span>
      }
    </div>
  `,
})
export class UiField {
  readonly label = input<string>();
  readonly required = input(false, { transform: booleanAttribute });
  readonly hint = input<string>();
  readonly error = input<string | null>(null);
}
