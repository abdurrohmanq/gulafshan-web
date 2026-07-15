import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProductSummary } from '@core/api/models/product.models';
import { PricePipe } from '../../pipes/price.pipe';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { UiIcon } from '../icon/icon';
import { UiRating } from '../rating/rating';
import { UiCareRow } from '../care-row/care-row';

const DIFFICULTY_LEVEL: Record<string, number> = {
  Beginner: 1,
  Intermediate: 2,
  Expert: 3,
};

/**
 * Mahsulot kartochkasi — eng ko'p qayta ishlatiladigan komponent (home, search,
 * favorites, store). Holatlar: oddiy · chegirma · stokda yo'q. Hover: wishlist + savat.
 * Holatsiz (presentational): biznes amallar `cartAdd`/`favoriteToggle` orqali ota'ga.
 * Dizayn: design_handoff/product-card.jsx.
 */
@Component({
  selector: 'ui-product-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, PricePipe, TranslatePipe, UiIcon, UiRating, UiCareRow],
  templateUrl: './product-card.html',
})
export class UiProductCard {
  readonly product = input.required<ProductSummary>();
  readonly faved = input(false);

  readonly cartAdd = output<ProductSummary>();
  readonly favoriteToggle = output<ProductSummary>();

  protected readonly difficultyLevel = computed(() => {
    const difficulty = this.product().difficulty;
    return difficulty ? (DIFFICULTY_LEVEL[difficulty] ?? null) : null;
  });

  protected onCartAdd(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    if (this.product().inStock) {
      this.cartAdd.emit(this.product());
    }
  }

  protected onFavoriteToggle(event: Event): void {
    // Yurakcha rasm linki (<a>) ichida — navigatsiyani to'xtatamiz, aks holda mahsulotga o'tib ketadi.
    event.preventDefault();
    event.stopPropagation();
    this.favoriteToggle.emit(this.product());
  }
}
