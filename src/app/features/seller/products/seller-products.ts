import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { UiButton } from '@shared/ui/button/button';

/**
 * Sotuvchi mahsulotlari ro'yxati. Hozir: sarlavha + "Yangi mahsulot" CTA + bo'sh holat.
 * Keyingi bosqichda: mahsulotlar jadvali (search storeId bo'yicha) + tahrirlash.
 */
@Component({
  selector: 'app-seller-products',
  imports: [RouterLink, UiButton],
  templateUrl: './seller-products.html',
})
export class SellerProducts {}
