import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { LinkPreview } from '../../core/models/url.model';
import { LinkService } from '../../core/services/link.service';
import { readApiError } from '../../core/services/toast.service';

/**
 * Interstitial the API redirects password-protected short codes to. It never
 * learns the destination until the password checks out server-side.
 */
@Component({
  selector: 'app-unlock',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  template: `
    <div class="unlock">
      <div class="card unlock__card">
        @if (loading()) {
          <p class="empty">Loading…</p>
        } @else if (unavailable()) {
          <h1>Link unavailable</h1>
          <p class="muted">{{ unavailable() }}</p>
        } @else if (preview(); as link) {
          <h1>This link is protected</h1>
          <p class="muted">
            {{ link.title || '/' + link.shortCode }} needs a password before it opens.
          </p>

          <form [formGroup]="form" (ngSubmit)="submit()">
            <div class="field">
              <label for="password">Password</label>
              <input
                id="password"
                class="input"
                type="password"
                autocomplete="off"
                formControlName="password"
              />
              @if (error()) {
                <span class="field__error">{{ error() }}</span>
              }
            </div>

            <button class="btn unlock__submit" type="submit" [disabled]="submitting()">
              {{ submitting() ? 'Checking…' : 'Open link' }}
            </button>
          </form>
        }
      </div>
    </div>
  `,
  styles: [
    `
      .unlock {
        display: flex;
        justify-content: center;
        align-items: center;
        min-height: 100vh;
        padding: 24px;
      }

      .unlock__card {
        width: 100%;
        max-width: 380px;
      }

      .unlock__card h1 {
        font-size: 20px;
      }

      .unlock__card > .muted {
        margin: 6px 0 22px;
        font-size: 14px;
      }

      .unlock__submit {
        width: 100%;
      }
    `,
  ],
})
export class UnlockComponent {
  readonly shortCode = input.required<string>();

  private readonly fb = inject(FormBuilder);
  private readonly links = inject(LinkService);

  protected readonly preview = signal<LinkPreview | null>(null);
  protected readonly loading = signal(true);
  protected readonly submitting = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly unavailable = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    password: ['', [Validators.required]],
  });

  constructor() {
    effect(() => {
      const code = this.shortCode();
      this.loading.set(true);

      this.links.preview(code).subscribe({
        next: (link) => {
          // An unprotected code reaching this page means the link changed
          // between the redirect and now — just go there.
          if (!link.requiresPassword && link.originalUrl) {
            window.location.href = link.originalUrl;
            return;
          }

          this.preview.set(link);
          this.loading.set(false);
        },
        error: (err) => {
          this.unavailable.set(readApiError(err, 'This link is not available'));
          this.loading.set(false);
        },
      });
    });
  }

  protected submit(): void {
    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.error.set(null);

    this.links.unlock(this.shortCode(), this.form.getRawValue().password).subscribe({
      next: (result) => {
        window.location.href = result.originalUrl;
      },
      error: (err) => {
        this.error.set(readApiError(err, 'Incorrect password'));
        this.submitting.set(false);
      },
    });
  }
}
