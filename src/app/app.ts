import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LoginDialog } from '@layout/login-dialog/login-dialog';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, LoginDialog],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected readonly title = signal('gulafshan-web');
}
