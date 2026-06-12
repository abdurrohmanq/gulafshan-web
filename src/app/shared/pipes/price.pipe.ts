import { Pipe, PipeTransform } from '@angular/core';
import { formatPrice } from '../utils/format-price';

/** {{ 120000 | price }} → "120 000". "so'm" qo'shimchasini template qo'shadi. */
@Pipe({ name: 'price' })
export class PricePipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    return value == null ? '' : formatPrice(value);
  }
}
