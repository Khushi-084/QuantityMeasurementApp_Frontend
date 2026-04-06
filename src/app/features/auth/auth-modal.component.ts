import { Component, EventEmitter, OnInit, AfterViewInit, Output, inject, NgZone } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-auth-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
<div class="overlay" (click)="onOverlayClick($event)">
  <div class="auth-modal">

    <div class="auth-modal-header">
      <div class="auth-tab-row">
        <button class="auth-tab" type="button"
                [class.active]="activeTab === 'login'"
                (click)="setTab('login')">Login</button>
        <button class="auth-tab" type="button"
                [class.active]="activeTab === 'signup'"
                (click)="setTab('signup')">Sign Up</button>
      </div>
      <button class="modal-x" type="button" (click)="close.emit()">
        <i class="fas fa-times"></i>
      </button>
    </div>

    <!-- ── LOGIN TAB ── -->
    <div *ngIf="activeTab === 'login'">
      <h2>Welcome Back</h2>
      <p class="auth-sub">Login to view your full records history</p>
      <div class="field">
        <label>Email</label>
        <input class="pink-input" type="email" placeholder="you@example.com"
               [(ngModel)]="loginEmail" name="loginEmail" />
      </div>
      <div class="field">
        <label>Password</label>
        <div class="pw-field">
          <input class="pink-input" [type]="showLoginPw ? 'text' : 'password'"
                 placeholder="Password" [(ngModel)]="loginPw" name="loginPw" />
          <button class="eye-btn" type="button" (click)="showLoginPw = !showLoginPw">
            <i class="fas" [class.fa-eye]="!showLoginPw" [class.fa-eye-slash]="showLoginPw"></i>
          </button>
        </div>
      </div>
      <div class="auth-err" *ngIf="loginErr">{{ loginErr }}</div>
      <button class="btn-pink full" type="button" [disabled]="loading" (click)="doLogin()">
        <i class="fas fa-sign-in-alt"></i>
        {{ loading ? 'Logging in...' : 'Login' }}
      </button>

      <div class="divider"><span>or</span></div>
      <div class="google-btn-wrapper">
        <div id="google-btn-login"></div>
        <div class="auth-err" *ngIf="googleErr">{{ googleErr }}</div>
      </div>

      <p class="switch-link">No account?
        <a href="#" (click)="setTabLink($event, 'signup')">Sign Up</a>
      </p>
    </div>

    <!-- ── SIGNUP TAB ── -->
    <div *ngIf="activeTab === 'signup'">
      <h2>Create Account</h2>
      <p class="auth-sub">Sign up to save and track your history</p>
      <div class="field">
        <label>Username</label>
        <input class="pink-input" type="text" placeholder="john_doe"
               [(ngModel)]="signupUser" name="signupUser" />
      </div>
      <div class="field">
        <label>Email</label>
        <input class="pink-input" type="email" placeholder="you@example.com"
               [(ngModel)]="signupEmail" name="signupEmail" />
      </div>
      <div class="field">
        <label>Password</label>
        <div class="pw-field">
          <input class="pink-input" [type]="showSignupPw ? 'text' : 'password'"
                 placeholder="Min 8 chars, upper, lower, digit, special"
                 [(ngModel)]="signupPw" name="signupPw" />
          <button class="eye-btn" type="button" (click)="showSignupPw = !showSignupPw">
            <i class="fas" [class.fa-eye]="!showSignupPw" [class.fa-eye-slash]="showSignupPw"></i>
          </button>
        </div>
      </div>
      <div class="auth-err" *ngIf="signupErr">{{ signupErr }}</div>
      <button class="btn-pink full" type="button" [disabled]="loading" (click)="doSignup()">
        <i class="fas fa-user-plus"></i>
        {{ loading ? 'Creating account...' : 'Create Account' }}
      </button>

      <div class="divider"><span>or</span></div>
      <div class="google-btn-wrapper">
        <div id="google-btn-signup"></div>
        <div class="auth-err" *ngIf="googleErr">{{ googleErr }}</div>
      </div>

      <p class="switch-link">Have an account?
        <a href="#" (click)="setTabLink($event, 'login')">Login</a>
      </p>
    </div>

  </div>
</div>
  `,
  styles: [`
    .google-btn-wrapper {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      margin-bottom: 8px;
      min-height: 44px;
    }
  `]
})
export class AuthModalComponent implements OnInit, AfterViewInit {
  @Output() close        = new EventEmitter<void>();
  @Output() loginSuccess = new EventEmitter<void>();

  // NgZone is CRITICAL — Google's SDK callback fires outside Angular's zone,
  // so without this, close/loginSuccess events won't trigger change detection
  // and the modal stays visible even after successful login.
  private zone = inject(NgZone);
  private auth = inject(AuthService);

  // Static flag ensures google.accounts.id.initialize() is called only ONCE
  // across all modal open/close cycles — prevents the GSI_LOGGER warning.
  private static googleInitialized = false;

  activeTab   : 'login' | 'signup' = 'login';
  loading      = false;
  loginErr     = '';
  signupErr    = '';
  googleErr    = '';
  showLoginPw  = false;
  showSignupPw = false;
  loginEmail   = '';
  loginPw      = '';
  signupUser   = '';
  signupEmail  = '';
  signupPw     = '';

  ngOnInit(): void {
    // Guard: only initialize once per app lifetime
    if (AuthModalComponent.googleInitialized) return;

    this.waitForGoogle(() => {
      (window as any).google.accounts.id.initialize({
        client_id: environment.googleClientId,
        // Wrap callback in NgZone.run() so Angular detects state changes
        callback: (response: { credential: string }) => {
          this.zone.run(() => this.handleGoogleCredential(response.credential));
        },
        auto_select: false,
        cancel_on_tap_outside: true,
      });
      AuthModalComponent.googleInitialized = true;
    });
  }

  ngAfterViewInit(): void {
    this.waitForGoogle(() => this.renderGoogleButtons());
  }

  setTab(tab: 'login' | 'signup'): void {
    this.activeTab = tab;
    this.loginErr  = '';
    this.signupErr = '';
    this.googleErr = '';
    setTimeout(() => this.renderGoogleButtons(), 50);
  }

  setTabLink(e: Event, tab: 'login' | 'signup'): void {
    e.preventDefault();
    this.setTab(tab);
  }

  onOverlayClick(e: MouseEvent): void {
    if ((e.target as HTMLElement).classList.contains('overlay')) {
      this.close.emit();
    }
  }

  private renderGoogleButtons(): void {
    const google = (window as any).google;
    if (!google?.accounts?.id) return;

    const opts = {
      type: 'standard' as const,
      theme: 'outline' as const,
      size: 'large' as const,
      text: 'signin_with' as const,
      shape: 'rectangular' as const,
      width: 300,
    };

    const loginEl  = document.getElementById('google-btn-login');
    const signupEl = document.getElementById('google-btn-signup');
    if (loginEl)  google.accounts.id.renderButton(loginEl,  opts);
    if (signupEl) google.accounts.id.renderButton(signupEl, opts);
  }

  private waitForGoogle(cb: () => void): void {
    if ((window as any).google?.accounts?.id) {
      cb();
    } else {
      const t = setInterval(() => {
        if ((window as any).google?.accounts?.id) {
          clearInterval(t);
          cb();
        }
      }, 100);
    }
  }

  private handleGoogleCredential(idToken: string): void {
    this.loading   = true;
    this.googleErr = '';
    this.loginErr  = '';
    this.signupErr = '';
    this.auth.googleLogin(idToken).subscribe({
      next: () => {
        this.loading = false;
        this.loginSuccess.emit();
        this.close.emit();
      },
      error: (e: Error) => {
        this.loading   = false;
        this.googleErr = e.message || 'Google login failed. Please try again.';
      }
    });
  }

  doLogin(): void {
    this.loginErr = '';
    if (!this.loginEmail.trim()) { this.loginErr = 'Please enter your email.'; return; }
    if (!this.loginPw)           { this.loginErr = 'Please enter your password.'; return; }
    this.loading = true;
    this.auth.login({ email: this.loginEmail.trim(), password: this.loginPw })
      .subscribe({
        next: () => { this.loading = false; this.loginSuccess.emit(); this.close.emit(); },
        error: (e: Error) => {
          this.loading  = false;
          this.loginErr = e.message || 'Login failed. Check your email and password.';
        }
      });
  }

  doSignup(): void {
    this.signupErr = '';
    const u = this.signupUser.trim(), em = this.signupEmail.trim(), pw = this.signupPw;
    if (!u || !em || !pw)      { this.signupErr = 'All fields are required.'; return; }
    if (u.length < 3)          { this.signupErr = 'Username must be at least 3 characters.'; return; }
    if (pw.length < 8)         { this.signupErr = 'Password must be at least 8 characters.'; return; }
    if (!/[A-Z]/.test(pw))     { this.signupErr = 'Password must include an uppercase letter.'; return; }
    if (!/[a-z]/.test(pw))     { this.signupErr = 'Password must include a lowercase letter.'; return; }
    if (!/[0-9]/.test(pw))     { this.signupErr = 'Password must include a digit.'; return; }
    if (!/[@$!%*?&]/.test(pw)) { this.signupErr = 'Password must include a special character: @$!%*?&'; return; }
    this.loading = true;
    this.auth.signup({ username: u, email: em, password: pw })
      .subscribe({
        next: () => { this.loading = false; this.loginSuccess.emit(); this.close.emit(); },
        error: (e: Error) => {
          this.loading   = false;
          this.signupErr = e.message || 'Signup failed. Please try again.';
        }
      });
  }
}