import { Injectable, inject, signal } from '@angular/core';
import { SellersApiService } from '@core/api/sellers-api.service';
import { SellerStatus } from '@core/api/models/seller.models';

/**
 * Admin sidebar badge'lari uchun jonli hisoblar. Shell va sahifalar shu yagona manbani
 * o'qiydi/yangilaydi — sidebar va sahifa sinxron qoladi, ortiqcha so'rovsiz.
 */
@Injectable({ providedIn: 'root' })
export class AdminCountsService {
  private readonly sellersApi = inject(SellersApiService);

  /** Ko'rib chiqilmagan (Pending) sotuvchi arizalari soni. */
  readonly pendingApplications = signal(0);

  refreshApplications(): void {
    this.sellersApi.countByStatus(SellerStatus.Pending).subscribe({
      next: (count) => this.pendingApplications.set(count),
    });
  }
}
