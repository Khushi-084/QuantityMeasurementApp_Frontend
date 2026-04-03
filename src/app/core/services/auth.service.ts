import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, Subject, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, AuthResponse, LoginRequest, SignupRequest } from '../models/models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly TOKEN_KEY    = 'qm_token';
  private readonly USERNAME_KEY = 'qm_username';
  private readonly EMAIL_KEY    = 'qm_email';

  private _token    = signal<string | null>(localStorage.getItem(this.TOKEN_KEY));
  private _username = signal<string | null>(localStorage.getItem(this.USERNAME_KEY));
  private _email    = signal<string | null>(localStorage.getItem(this.EMAIL_KEY));

  readonly isLoggedIn = computed(() => !!this._token());
  readonly username   = computed(() => this._username());
  readonly email      = computed(() => this._email());
  readonly token      = computed(() => this._token());

  /** AppComponent subscribes to this to open the auth modal from anywhere */
  readonly openModal$ = new Subject<void>();

  constructor(private http: HttpClient) {}

  /** Call this from any component to open the login/signup modal */
  requestOpenModal(): void { this.openModal$.next(); }

  login(req: LoginRequest): Observable<ApiResponse<AuthResponse>> {
    return this.http
      .post<ApiResponse<AuthResponse>>(`${environment.apiBase}/users/login`, req)
      .pipe(tap(res => this.saveSession(res.data)));
  }

  signup(req: SignupRequest): Observable<ApiResponse<AuthResponse>> {
    return this.http
      .post<ApiResponse<AuthResponse>>(`${environment.apiBase}/users/signup`, req)
      .pipe(tap(res => this.saveSession(res.data)));
  }

  /**
   * Google login — sends the Google ID Token (credential) to the backend.
   * Works for both One Tap callback and popup button flow.
   * Backend endpoint: POST /api/v1/users/google-login
   */
  googleLogin(idToken: string): Observable<ApiResponse<AuthResponse>> {
    return this.http
      .post<ApiResponse<AuthResponse>>(`${environment.apiBase}/users/google-login`, { idToken })
      .pipe(tap(res => this.saveSession(res.data)));
  }

  logout(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USERNAME_KEY);
    localStorage.removeItem(this.EMAIL_KEY);
    this._token.set(null);
    this._username.set(null);
    this._email.set(null);
  }

  private saveSession(data: AuthResponse): void {
    localStorage.setItem(this.TOKEN_KEY,    data.token);
    localStorage.setItem(this.USERNAME_KEY, data.username);
    localStorage.setItem(this.EMAIL_KEY,    data.email);
    this._token.set(data.token);
    this._username.set(data.username);
    this._email.set(data.email);
  }
}
