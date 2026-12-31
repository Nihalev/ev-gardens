import { Component, input, output } from '@angular/core';

export type HeaderPage = 'home' | 'shop' | 'bag' | 'contact' | 'admin';

@Component({
  selector: 'app-header',
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header {
  readonly activePage = input<HeaderPage>('home');
  readonly cartCount = input(0);
  readonly searchQuery = input('');
  readonly isAuthenticated = input(false);
  readonly canManage = input(false);
  readonly isAdmin = input(false);

  readonly pageSelected = output<HeaderPage>();
  readonly searchChanged = output<string>();
  readonly searchSubmitted = output<void>();
  readonly wishlistRequested = output<void>();
  readonly loginRequested = output<void>();
  readonly signOutRequested = output<void>();
}
