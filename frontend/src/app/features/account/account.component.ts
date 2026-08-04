import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';

import { AuthService } from '../../core/services/auth.service';
import { ToastService, readApiError } from '../../core/services/toast.service';
import { UserService } from '../../core/services/user.service';

@Component({
  selector: 'app-account',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  template: `
    <h1>Account</h1>
    <p class="muted subtitle">Signed in as {{ auth.user()?.email }}</p>

    <section class="card panel">
      <h2>Profile</h2>
      <form [formGroup]="profileForm" (ngSubmit)="saveProfile()">
        <div class="field">
          <label for="name">Name</label>
          <input id="name" class="input" formControlName="name" />
        </div>
        <div class="field">
          <label for="email">Email</label>
          <input id="email" class="input" type="email" formControlName="email" />
        </div>
        <button class="btn" type="submit" [disabled]="savingProfile()">
          {{ savingProfile() ? 'Saving…' : 'Save profile' }}
        </button>
      </form>
    </section>

    <section class="card panel">
      <h2>Password</h2>
      <p class="muted panel__note">
        Changing your password signs you out everywhere, including here.
      </p>
      <form [formGroup]="passwordForm" (ngSubmit)="changePassword()">
        <div class="field">
          <label for="currentPassword">Current password</label>
          <input
            id="currentPassword"
            class="input"
            type="password"
            autocomplete="current-password"
            formControlName="currentPassword"
          />
        </div>
        <div class="field">
          <label for="newPassword">New password</label>
          <input
            id="newPassword"
            class="input"
            type="password"
            autocomplete="new-password"
            formControlName="newPassword"
          />
          @if (passwordError()) {
            <span class="field__error">{{ passwordError() }}</span>
          }
        </div>
        <button class="btn" type="submit" [disabled]="savingPassword()">
          {{ savingPassword() ? 'Updating…' : 'Change password' }}
        </button>
      </form>
    </section>

    <section class="card panel panel--danger">
      <h2>Delete account</h2>
      <p class="muted panel__note">
        Removes your account, every link you created and all of their click history.
        This cannot be undone.
      </p>
      <button class="btn btn--danger" type="button" (click)="deleteAccount()">
        Delete my account
      </button>
    </section>
  `,
  styles: [
    `
      h1 {
        font-size: 22px;
      }

      .subtitle {
        margin: 4px 0 22px;
        font-size: 14px;
      }

      .panel {
        max-width: 520px;
        margin-bottom: 16px;
      }

      .panel h2 {
        font-size: 15px;
        margin-bottom: 14px;
      }

      .panel__note {
        margin: -6px 0 16px;
        font-size: 13px;
      }

      .panel--danger {
        border-color: var(--danger);
      }
    `,
  ],
})
export class AccountComponent {
  private readonly fb = inject(FormBuilder);
  private readonly users = inject(UserService);
  private readonly toasts = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly auth = inject(AuthService);

  protected readonly savingProfile = signal(false);
  protected readonly savingPassword = signal(false);
  protected readonly passwordError = signal<string | null>(null);

  protected readonly profileForm = this.fb.nonNullable.group({
    name: [this.auth.user()?.name ?? '', [Validators.required, Validators.minLength(3)]],
    email: [this.auth.user()?.email ?? '', [Validators.required, Validators.email]],
  });

  protected readonly passwordForm = this.fb.nonNullable.group({
    currentPassword: ['', [Validators.required]],
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
  });

  protected saveProfile(): void {
    if (this.profileForm.invalid || this.savingProfile()) {
      this.profileForm.markAllAsTouched();
      return;
    }

    this.savingProfile.set(true);

    this.users.updateProfile(this.profileForm.getRawValue()).subscribe({
      next: (user) => {
        this.auth.setUser(user);
        this.toasts.success('Profile updated');
        this.savingProfile.set(false);
      },
      error: (err) => {
        this.toasts.fromHttpError(err, 'Could not update profile');
        this.savingProfile.set(false);
      },
    });
  }

  protected changePassword(): void {
    if (this.passwordForm.invalid || this.savingPassword()) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    this.savingPassword.set(true);
    this.passwordError.set(null);

    this.users.changePassword(this.passwordForm.getRawValue()).subscribe({
      next: () => {
        // The server revoked every refresh token, so this session is over too.
        this.auth.clearSession();
        this.toasts.success('Password changed — please sign in again');
        this.router.navigateByUrl('/login');
      },
      error: (err) => {
        this.passwordError.set(readApiError(err, 'Could not change password'));
        this.savingPassword.set(false);
      },
    });
  }

  protected deleteAccount(): void {
    const confirmed = window.confirm(
      'Delete your account, all links and all analytics? This cannot be undone.',
    );

    if (!confirmed) {
      return;
    }

    this.users.deleteAccount().subscribe({
      next: () => {
        this.auth.clearSession();
        this.toasts.success('Account deleted');
        this.router.navigateByUrl('/login');
      },
      error: (err) => this.toasts.fromHttpError(err, 'Could not delete account'),
    });
  }
}
