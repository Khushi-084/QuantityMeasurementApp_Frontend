import { Component, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService }     from '../../core/services/auth.service';
import { AppStateService } from '../../core/services/state.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule],
  template: `
<div class="page-card profile-card">

  <div class="profile-avatar-big">{{ avatarLetter() }}</div>

  <h2 style="margin-top:1rem;font-family:'Poppins',sans-serif">
    {{ auth.isLoggedIn() ? auth.username() : 'Guest' }}
  </h2>

  <p style="color:#b06080;margin-bottom:1rem">
    {{ auth.isLoggedIn() ? auth.email() : '' }}
  </p>

  <div class="profile-badge" *ngIf="auth.isLoggedIn()">Registered User</div>

  <button class="btn-pink" style="margin-top:1.5rem" (click)="authAction()">
    <i class="fas"
       [class.fa-sign-in-alt]="!auth.isLoggedIn()"
       [class.fa-sign-out-alt]="auth.isLoggedIn()"></i>
    {{ auth.isLoggedIn() ? 'Logout' : 'Login / Sign Up' }}
  </button>

  <div class="profile-stats" *ngIf="auth.isLoggedIn()">
    <div class="ps-item">
      <span>{{ state.allRecords().length }}</span>
      <label>Total Ops</label>
    </div>
    <div class="ps-item">
      <span>{{ conversionCount() }}</span>
      <label>Conversions</label>
    </div>
    <div class="ps-item">
      <span>{{ errorCount() }}</span>
      <label>Errors</label>
    </div>
  </div>

</div>
  `
})
export class ProfileComponent {
  readonly auth  = inject(AuthService);
  readonly state = inject(AppStateService);
  private  router = inject(Router);

  avatarLetter    = computed(() => (this.auth.username() ?? 'G').charAt(0).toUpperCase());
  conversionCount = computed(() => this.state.allRecords().filter(r => r.operationType === 'CONVERT').length);
  errorCount      = computed(() => this.state.allRecords().filter(r => r.hasError).length);

  authAction(): void {
    if (this.auth.isLoggedIn()) {
      this.auth.logout();
      this.state.clearRecords();
      this.router.navigate(['']);
    } else {
      // Triggers the modal in AppComponent via the shared Subject
      this.auth.requestOpenModal();
    }
  }
}
