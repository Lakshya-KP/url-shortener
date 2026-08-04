import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, finalize, map, of, shareReplay, switchMap, tap, throwError } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api.model';
import { AuthResult, LoginPayload, RegisterPayload, User } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/auth`;

  /**
   * The access token lives in memory only. Persisting it to localStorage would
   * expose it to any XSS on the page; the refresh token is an httpOnly cookie
   * the browser handles for us, so a reload restores the session instead.
   */
  private readonly accessTokenSignal = signal<string | null>(null);
  private readonly userSignal = signal<User | null>(null);
  private readonly sessionRestoredSignal = signal(false);

  readonly user = this.userSignal.asReadonly();
  readonly sessionRestored = this.sessionRestoredSignal.asReadonly();
  readonly isAuthenticated = computed(() => this.userSignal() !== null);
  readonly isAdmin = computed(() => this.userSignal()?.role === 'ADMIN');

  /** In-flight refresh, shared so parallel 401s trigger one network call. */
  private refreshRequest: Observable<string> | null = null;

  get accessToken(): string | null {
    return this.accessTokenSignal();
  }

  login(payload: LoginPayload): Observable<User> {
    return this.http
      .post<ApiResponse<AuthResult>>(`${this.base}/login`, payload, {
        withCredentials: true,
      })
      .pipe(map((res) => this.applySession(res.data)));
  }

  register(payload: RegisterPayload): Observable<User> {
    return this.http
      .post<ApiResponse<AuthResult>>(`${this.base}/register`, payload, {
        withCredentials: true,
      })
      .pipe(map((res) => this.applySession(res.data)));
  }

  logout(): Observable<unknown> {
    return this.http
      .post<ApiResponse<null>>(`${this.base}/logout`, {}, { withCredentials: true })
      .pipe(
        catchError(() => of(null)),
        tap(() => this.clearSession()),
      );
  }

  logoutAll(): Observable<unknown> {
    return this.http
      .post<ApiResponse<null>>(`${this.base}/logout-all`, {}, { withCredentials: true })
      .pipe(
        catchError(() => of(null)),
        tap(() => this.clearSession()),
      );
  }

  refreshAccessToken(): Observable<string> {
    if (this.refreshRequest) {
      return this.refreshRequest;
    }

    this.refreshRequest = this.http
      .post<ApiResponse<{ accessToken: string }>>(
        `${this.base}/refresh`,
        {},
        { withCredentials: true },
      )
      .pipe(
        map((res) => res.data.accessToken),
        tap((token) => this.accessTokenSignal.set(token)),
        catchError((error) => {
          this.clearSession();
          return throwError(() => error);
        }),
        finalize(() => {
          this.refreshRequest = null;
        }),
        shareReplay({ bufferSize: 1, refCount: false }),
      );

    return this.refreshRequest;
  }

  /**
   * Runs once at bootstrap. A missing or expired refresh cookie is the normal
   * signed-out case, so it resolves rather than erroring.
   */
  restoreSession(): Observable<User | null> {
    return this.refreshAccessToken().pipe(
      switchMap(() => this.fetchCurrentUser()),
      tap((user) => this.userSignal.set(user)),
      catchError(() => {
        this.clearSession();
        return of(null);
      }),
      tap(() => this.sessionRestoredSignal.set(true)),
    );
  }

  fetchCurrentUser(): Observable<User> {
    return this.http
      .get<ApiResponse<User>>(`${environment.apiUrl}/users/me`)
      .pipe(map((res) => res.data));
  }

  setUser(user: User): void {
    this.userSignal.set(user);
  }

  clearSession(): void {
    this.accessTokenSignal.set(null);
    this.userSignal.set(null);
  }

  private applySession(result: AuthResult): User {
    this.accessTokenSignal.set(result.accessToken);
    this.userSignal.set(result.user);
    this.sessionRestoredSignal.set(true);
    return result.user;
  }
}
