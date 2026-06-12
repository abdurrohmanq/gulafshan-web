import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

type ButtonVariant = 'primary' | 'outline' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors duration-fast disabled:opacity-60 disabled:cursor-not-allowed';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-primary-700 text-neutral-0 hover:bg-primary-600',
  outline: 'border border-neutral-200 bg-neutral-0 text-neutral-700 hover:border-primary-500 hover:text-primary-700',
  ghost: 'text-neutral-700 hover:bg-neutral-100',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'px-3 py-2 text-small',
  md: 'px-4 py-2.5 text-body',
  lg: 'px-5 py-3 text-body',
};

/**
 * Dizayn tugmasi. Native `<button>`/`<a>` ustida atribut selektor — semantika saqlanadi.
 * Foydalanish: `<button ui-button variant="outline" size="sm">...</button>`.
 */
@Component({
  selector: 'button[ui-button], a[ui-button]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content />',
  host: { '[class]': 'classes()' },
})
export class UiButton {
  readonly variant = input<ButtonVariant>('primary');
  readonly size = input<ButtonSize>('md');
  readonly block = input(false);

  protected readonly classes = computed(() =>
    [BASE, VARIANTS[this.variant()], SIZES[this.size()], this.block() ? 'w-full' : ''].join(' '),
  );
}
