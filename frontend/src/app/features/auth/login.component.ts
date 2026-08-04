import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { AuthService } from '../../core/services/auth.service';
import { readApiError } from '../../core/services/toast.service';

@Component({
  selector: 'app-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth">
      <form class="card auth__card" [formGroup]="form" (ngSubmit)="submit()">
        <h1>Sign in</h1>
        <p class="muted">Manage your short links and see who clicks them.</p>

        <div class="field">
          <label for="email">Email</label>
          <input
            id="email"
            class="input"
            type="email"
            autocomplete="email"
            formControlName="email"
          />
          @if (showError('email')) {
            <span class="field__error">Enter a valid email address</span>
          }
        </div>

        <div class="field">
          <label for="password">Password</label>
          <input
            id="password"
            class="input"
            type="password"
            autocomplete="current-password"
            formControlName="password"
          />
          @if (showError('password')) {
            <span class="field__error">Password is required</span>
          }
        </div>

        @if (error()) {
          <p class="field__error">{{ error() }}</p>
        }

        <button class="btn auth__submit" type="submit" [disabled]="loading()">
          {{ loading() ? 'Signing in…' : 'Sign in' }}
        </button>

        <p class="auth__alt muted">
          No account? <a routerLink="/register">Create one</a>
        </p>
      </form>
    </div>
  `,
  styles: [
    `
      .auth {
        display: flex;
        justify-content: center;
        align-items: center;
        min-height: 100vh;
        padding: 24px;
      }

      .auth__card {
        width: 100%;
        max-width: 380px;
      }

      .auth__card h1 {
        font-size: 22px;
      }

      .auth__card > .muted {
        margin: 6px 0 22px;
        font-size: 14px;
      }

      .auth__submit {
        width: 100%;
      }

      .auth__alt {
        margin: 16px 0 0;
        text-align: center;
        font-size: 14px;
      }
    `,
  ],
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  protected showError(control: 'email' | 'password'): boolean {
    const field = this.form.controls[control];
    return field.invalid && (field.dirty || field.touched);
  }

  protected submit(): void {
    if (this.form.invalid || this.loading()) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.error.set(null);

    this.auth.login(this.form.getRawValue()).subscribe({
      next: () => {
        // Send the user back where the guard interrupted them.
        const returnUrl =
          this.route.snapshot.queryParamMap.get('returnUrl') ?? '/dashboard';
        this.router.navigateByUrl(returnUrl);
      },
      error: (err) => {
        this.error.set(readApiError(err, 'Could not sign in'));
        this.loading.set(false);
      },
    });
  }
}
