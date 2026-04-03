import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterOutlet, RouterLink, RouterLinkActive, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { AuthService }        from './core/services/auth.service';
import { AppStateService }    from './core/services/state.service';
import { AuthModalComponent } from './features/auth/auth-modal.component';

interface NavItem {
  path: string; label: string; icon: string; requiresAuth?: boolean;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterOutlet, RouterLink, RouterLinkActive, AuthModalComponent],
  template: `
<aside class="sidebar">
  <div class="sidebar-brand">
    <div class="brand-icon"><i class="fas fa-balance-scale"></i></div>
    <span class="brand-name">MeasureMate</span>
  </div>
  <nav class="sidebar-nav">
    <a class="nav-item"
       *ngFor="let item of navItems"
       [routerLink]="item.path"
       routerLinkActive="active"
       [routerLinkActiveOptions]="{ exact: item.path === '' }"
       (click)="onNavClick($event, item)">
      <div class="nav-icon"><i class="fas" [ngClass]="item.icon"></i></div>
      <span>{{ item.label }}</span>
    </a>
  </nav>
  <div class="sidebar-footer">
    <button class="logout-btn" (click)="handleLogout()">
      <div class="nav-icon"><i class="fas fa-sign-out-alt"></i></div>
      <span>{{ auth.isLoggedIn() ? 'Log Out' : 'Log In' }}</span>
    </button>
  </div>
</aside>

<div class="main-wrapper">
  <header class="topbar">
    <div class="topbar-left">
      <div class="page-title-block">
        <h1>{{ pageTitle() }}</h1>
        <p>{{ pageSub() }}</p>
      </div>
    </div>
    <div class="topbar-right">
      <div class="search-box">
        <i class="fas fa-search"></i>
        <input type="text" placeholder="Search records..."
               [(ngModel)]="searchQuery" (keyup.enter)="onSearch()" />
      </div>
    </div>
  </header>
  <div class="page active">
    <router-outlet></router-outlet>
  </div>
</div>

<app-auth-modal
  *ngIf="showAuthModal"
  (close)="showAuthModal = false"
  (loginSuccess)="onLoginSuccess()">
</app-auth-modal>
  `
})
export class AppComponent implements OnInit {
  readonly auth   = inject(AuthService);
  private  state  = inject(AppStateService);
  private  router = inject(Router);

  showAuthModal = false;
  searchQuery   = '';

  navItems: NavItem[] = [
    { path: '',           label: 'Overview',       icon: 'fa-home'            },
    { path: 'converter',  label: 'Unit Converter',  icon: 'fa-ruler-combined'  },
    { path: 'operations', label: 'Qty Operations',  icon: 'fa-bolt'            },
    { path: 'records',    label: 'Records',         icon: 'fa-clipboard-list', requiresAuth: true },
    { path: 'profile',    label: 'Profile',         icon: 'fa-user'            },
  ];

  private pageTitles: Record<string, { h: string; sub: string }> = {
    '':           { h: 'Overview',       sub: 'Your measurement hub'           },
    'converter':  { h: 'Unit Converter', sub: 'Convert between any units'      },
    'operations': { h: 'Qty Operations', sub: 'Compare, add, subtract, divide' },
    'records':    { h: 'Records',        sub: 'Your operation history'         },
    'profile':    { h: 'Profile',        sub: 'Your account details'           },
  };

  private currentPath = signal('');
  pageTitle = computed(() => this.pageTitles[this.currentPath()]?.h   ?? 'MeasureMate');
  pageSub   = computed(() => this.pageTitles[this.currentPath()]?.sub ?? '');

  ngOnInit(): void {
    // Track route changes for page title
    this.router.events
      .pipe(filter(e => e instanceof NavigationEnd))
      .subscribe(e => {
        const raw  = (e as NavigationEnd).urlAfterRedirects;
        const path = raw.split('?')[0].replace(/^\//, '');
        this.currentPath.set(path);
        // authGuard redirects here with ?openAuth=true
        if (raw.includes('openAuth=true') && !this.auth.isLoggedIn()) {
          this.showAuthModal = true;
          this.router.navigate([path || ''], { replaceUrl: true });
        }
      });

    // Any component can trigger the modal via AuthService.requestOpenModal()
    this.auth.openModal$.subscribe(() => { this.showAuthModal = true; });
  }

  onNavClick(e: Event, item: NavItem): void {
    if (item.requiresAuth && !this.auth.isLoggedIn()) {
      e.preventDefault();
      this.showAuthModal = true;
    }
  }

  handleLogout(): void {
    if (this.auth.isLoggedIn()) {
      this.auth.logout();
      this.state.clearRecords();
      this.router.navigate(['']);
    } else {
      this.showAuthModal = true;
    }
  }

  onLoginSuccess(): void {
    this.showAuthModal = false;
    this.router.navigate(['records']);
  }

  onSearch(): void {
    if (!this.searchQuery.trim()) return;
    if (!this.auth.isLoggedIn()) { this.showAuthModal = true; return; }
    this.router.navigate(['records']);
  }
}
