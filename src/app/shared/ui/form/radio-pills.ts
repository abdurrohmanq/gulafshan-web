import { ChangeDetectionStrategy, Component, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TranslatePipe } from '@shared/pipes/translate.pipe';

export interface PillOption {
  value: string | number;
  label: string;
}

/**
 * Pill ko'rinishidagi yagona tanlov (single-select). Reactive forms bilan ishlaydi.
 * careGuide qadamlarida (sug'orish/yorug'lik/...) ishlatiladi. Dizayn: seller-product-wizard.jsx (CarePills).
 */
@Component({
  selector: 'ui-radio-pills',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => UiRadioPills), multi: true },
  ],
  imports: [TranslatePipe],
  template: `
    <div class="flex flex-wrap gap-2">
      @for (option of options(); track option.value) {
        <button
          type="button"
          (click)="select(option.value)"
          class="rounded-full border px-3.5 py-2 text-small font-medium transition-colors duration-fast"
          [class]="
            value() === option.value
              ? 'border-primary-700 bg-primary-100 text-primary-700'
              : 'border-neutral-200 bg-neutral-0 text-neutral-700 hover:border-primary-500'
          ">
          {{ option.label | translate }}
        </button>
      }
    </div>
  `,
})
export class UiRadioPills implements ControlValueAccessor {
  readonly options = input.required<PillOption[]>();

  protected readonly value = signal<string | number | null>(null);
  private onChange: (value: string | number | null) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: string | number | null): void {
    this.value.set(value);
  }
  registerOnChange(fn: (value: string | number | null) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  protected select(value: string | number): void {
    this.value.set(value);
    this.onChange(value);
    this.onTouched();
  }
}
