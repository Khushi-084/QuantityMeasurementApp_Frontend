import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AppStateService } from '../../core/services/state.service';
import { AuthService }     from '../../core/services/auth.service';

@Component({
  selector: 'app-overview',
  standalone: true,
  imports: [CommonModule],
  template: `
<div class="stats-grid">
  <div class="stat-card stat-purple">
    <div class="stat-icon"><i class="fas fa-ruler"></i></div>
    <div class="stat-info">
      <div class="stat-label">Conversions Done</div>
      <div class="stat-value">{{ state.sessionConversions() }}</div>
    </div>
    <div class="stat-bg-shape"></div>
  </div>
  <div class="stat-card stat-pink">
    <div class="stat-icon"><i class="fas fa-bolt"></i></div>
    <div class="stat-info">
      <div class="stat-label">Operations Done</div>
      <div class="stat-value">{{ state.sessionOperations() }}</div>
    </div>
    <div class="stat-bg-shape"></div>
  </div>
  <div class="stat-card stat-rose">
    <div class="stat-icon"><i class="fas fa-clipboard-list"></i></div>
    <div class="stat-info">
      <div class="stat-label">Saved Records</div>
      <div class="stat-value">{{ auth.isLoggedIn() ? state.recordCount() : 0 }}</div>
    </div>
    <div class="stat-bg-shape"></div>
  </div>
  <div class="stat-card stat-light">
    <div class="stat-icon"><i class="fas fa-star"></i></div>
    <div class="stat-info">
      <div class="stat-label">Favourites</div>
      <div class="stat-value">—</div>
    </div>
    <div class="stat-bg-shape"></div>
  </div>
</div>

<div class="two-col">
  <div class="panel">
    <h3 class="panel-title">Quick Actions</h3>
    <div class="quick-actions">
      <button class="qa-btn" (click)="router.navigate(['converter'])">
        <div class="qa-icon qa-blue"><i class="fas fa-ruler-combined"></i></div>
        <span>Convert Units</span>
      </button>
      <button class="qa-btn" (click)="router.navigate(['operations'])">
        <div class="qa-icon qa-yellow"><i class="fas fa-bolt"></i></div>
        <span>Quantity Operations</span>
      </button>
      <button class="qa-btn" (click)="router.navigate(['records'])">
        <div class="qa-icon qa-pink"><i class="fas fa-clipboard-list"></i></div>
        <span>View Records</span>
      </button>
    </div>
  </div>

  <div class="panel">
    <h3 class="panel-title">Recent Activity</h3>
    <div class="activity-list">
      <div class="no-activity" *ngIf="!state.activityLog().length">
        No activity yet. Start converting!
      </div>
      <div class="activity-item" *ngFor="let a of state.activityLog()">
        <div class="activity-dot"></div>
        <div>
          <div class="activity-text">{{ a.text }}</div>
          <div class="activity-time">{{ a.cat }} - {{ a.time | date:'shortTime' }}</div>
        </div>
      </div>
    </div>
  </div>
</div>
  `
})
export class OverviewComponent {
  state  = inject(AppStateService);
  auth   = inject(AuthService);
  router = inject(Router);
}
