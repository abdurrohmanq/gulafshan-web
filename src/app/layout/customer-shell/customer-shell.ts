import { Component, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';

/** Xaridor (customer) tomoni layout: sticky header + kontent + footer. */
@Component({
  selector: 'app-customer-shell',
  imports: [RouterOutlet, RouterLink],
  templateUrl: './customer-shell.html',
})
export class CustomerShell {
  protected readonly auth = inject(AuthService);
}
