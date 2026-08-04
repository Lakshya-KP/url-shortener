import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged, switchMap } from 'rxjs';

import {
  AliasAvailability,
  CreateLinkPayload,
  ShortLink,
  UpdateLinkPayload,
} from '../../core/models/url.model';
import { LinkService } from '../../core/services/link.service';
import { ToastService, readApiError } from '../../core/services/toast.service';

/** `datetime-local` produces a local-time string; the API wants an instant. */
function toIsoOrNull(value: string): string | null {
  if (!value) {
    return null;
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

/** Inverse of the above, for prefilling the edit form. */
function toLocalInput(iso: string | null): string {
  if (!iso) {
    return '';
  }

  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');

  return [
    date.getFullYear(),
    '-',
    pad(date.getMonth() + 1),
    '-',
    pad(date.getDate()),
    'T',
    pad(date.getHours()),
    ':',
    pad(date.getMinutes()),
  ].join('');
}

@Component({
  selector: 'app-link-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="head">
      <h1>{{ isEdit() ? 'Edit link' : 'New link' }}</h1>
      <a class="btn btn--ghost" routerLink="/links">Cancel</a>
    </div>

    <form class="card form" [formGroup]="form" (ngSubmit)="submit()">
      <div class="field">
        <label for="originalUrl">Destination URL</label>
        <input
          id="originalUrl"
          class="input"
          type="url"
          placeholder="https://example.com/a/very/long/path"
          formControlName="originalUrl"
        />
        @if (invalid('originalUrl')) {
          <span class="field__error">Enter a valid http or https URL</span>
        }
      </div>

      <div class="field">
        <label for="title">Title <span class="muted">(optional)</span></label>
        <input id="title" class="input" formControlName="title" />
        <span class="field__hint">Only you see this — it makes the list searchable.</span>
      </div>

      @if (!isEdit()) {
        <div class="field">
          <label for="customAlias">Custom alias <span class="muted">(optional)</span></label>
          <input
            id="customAlias"
            class="input"
            placeholder="my-campaign"
            formControlName="customAlias"
          />
          @if (invalid('customAlias')) {
            <span class="field__error">
              4–32 characters: letters, numbers, hyphens and underscores
            </span>
          } @else if (aliasStatus(); as status) {
            <span [class]="status.available ? 'field__hint' : 'field__error'">
              {{ status.available ? 'Available' : status.reason }}
            </span>
          } @else {
            <span class="field__hint">Leave blank for a generated code.</span>
          }
        </div>
      }

      <div class="field">
        <label for="expiresAt">Expires <span class="muted">(optional)</span></label>
        <input
          id="expiresAt"
          class="input"
          type="datetime-local"
          formControlName="expiresAt"
        />
        <span class="field__hint">After this, the link stops resolving.</span>
      </div>

      <div class="field">
        <label for="password">
          Password
          <span class="muted">
            {{ hasExistingPassword() ? '(leave blank to keep current)' : '(optional)' }}
          </span>
        </label>
        <input
          id="password"
          class="input"
          type="password"
          autocomplete="new-password"
          formControlName="password"
          [attr.disabled]="removePassword.value ? '' : null"
        />
        @if (invalid('password')) {
          <span class="field__error">Password must be at least 4 characters</span>
        } @else {
          <span class="field__hint">Visitors must enter this before the redirect.</span>
        }
      </div>

      @if (hasExistingPassword()) {
        <label class="checkbox">
          <input type="checkbox" [formControl]="removePassword" />
          Remove the password from this link
        </label>
      }

      @if (isEdit()) {
        <label class="checkbox">
          <input type="checkbox" formControlName="isActive" />
          Link is active
        </label>
      }

      @if (error()) {
        <p class="field__error">{{ error() }}</p>
      }

      <div class="form__actions">
        <button class="btn" type="submit" [disabled]="saving()">
          {{ saving() ? 'Saving…' : isEdit() ? 'Save changes' : 'Create link' }}
        </button>
      </div>
    </form>
  `,
  styles: [
    `
      .head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        margin-bottom: 22px;
      }

      .head h1 {
        font-size: 22px;
      }

      .form {
        max-width: 560px;
      }

      .checkbox {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 16px;
        font-size: 14px;
      }

      .form__actions {
        margin-top: 8px;
      }
    `,
  ],
})
export class LinkFormComponent {
  /** Bound from the route param by withComponentInputBinding. */
  readonly id = input<string | undefined>();

  private readonly fb = inject(FormBuilder);
  private readonly links = inject(LinkService);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);

  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly aliasStatus = signal<AliasAvailability | null>(null);
  protected readonly hasExistingPassword = signal(false);
  protected readonly isEdit = signal(false);

  protected readonly removePassword = this.fb.nonNullable.control(false);

  protected readonly form = this.fb.nonNullable.group({
    originalUrl: ['', [Validators.required, Validators.pattern(/^https?:\/\/.+/i)]],
    title: [''],
    customAlias: ['', [Validators.pattern(/^[a-zA-Z0-9_-]{4,32}$/)]],
    expiresAt: [''],
    password: ['', [Validators.minLength(4)]],
    isActive: [true],
  });

  constructor() {
    effect(() => {
      const routeId = this.id();

      this.isEdit.set(!!routeId);

      if (routeId) {
        this.loadExisting(Number(routeId));
      }
    });

    this.form.controls.customAlias.valueChanges
      .pipe(
        debounceTime(350),
        distinctUntilChanged(),
        switchMap((alias) => {
          const control = this.form.controls.customAlias;

          if (!alias || control.invalid) {
            this.aliasStatus.set(null);
            return [];
          }

          return this.links.checkAlias(alias);
        }),
        takeUntilDestroyed(),
      )
      .subscribe({
        next: (status) => this.aliasStatus.set(status),
        error: () => this.aliasStatus.set(null),
      });
  }

  protected invalid(control: keyof typeof this.form.controls): boolean {
    const field = this.form.controls[control];
    return field.invalid && (field.dirty || field.touched);
  }

  protected submit(): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.error.set(null);

    const request = this.isEdit()
      ? this.links.update(Number(this.id()), this.buildUpdatePayload())
      : this.links.create(this.buildCreatePayload());

    request.subscribe({
      next: (link: ShortLink) => {
        this.toasts.success(this.isEdit() ? 'Link updated' : `Created ${link.shortUrl}`);
        this.router.navigate(['/links', link.id]);
      },
      error: (err) => {
        this.error.set(readApiError(err, 'Could not save link'));
        this.saving.set(false);
      },
    });
  }

  private buildCreatePayload(): CreateLinkPayload {
    const value = this.form.getRawValue();

    const payload: CreateLinkPayload = { originalUrl: value.originalUrl.trim() };

    if (value.title.trim()) {
      payload.title = value.title.trim();
    }

    if (value.customAlias.trim()) {
      payload.customAlias = value.customAlias.trim();
    }

    const expiresAt = toIsoOrNull(value.expiresAt);
    if (expiresAt) {
      payload.expiresAt = expiresAt;
    }

    if (value.password) {
      payload.password = value.password;
    }

    return payload;
  }

  private buildUpdatePayload(): UpdateLinkPayload {
    const value = this.form.getRawValue();

    const payload: UpdateLinkPayload = {
      originalUrl: value.originalUrl.trim(),
      title: value.title.trim() || null,
      expiresAt: toIsoOrNull(value.expiresAt),
      isActive: value.isActive,
    };

    // null clears the password; omitting the key leaves the stored hash alone.
    if (this.removePassword.value) {
      payload.password = null;
    } else if (value.password) {
      payload.password = value.password;
    }

    return payload;
  }

  private loadExisting(id: number): void {
    this.links.get(id).subscribe({
      next: (link) => {
        this.hasExistingPassword.set(link.hasPassword);
        this.form.patchValue({
          originalUrl: link.originalUrl,
          title: link.title ?? '',
          expiresAt: toLocalInput(link.expiresAt),
          isActive: link.isActive,
        });
      },
      error: (err) => {
        this.toasts.fromHttpError(err, 'Could not load link');
        this.router.navigateByUrl('/links');
      },
    });
  }
}
