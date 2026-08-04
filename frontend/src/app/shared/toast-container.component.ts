import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { ToastService } from '../core/services/toast.service';

@Component({
  selector: 'app-toast-container',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="toasts" role="status" aria-live="polite">
      @for (toast of toasts.toasts(); track toast.id) {
        <div class="toast" [class]="'toast--' + toast.kind">
          <span>{{ toast.message }}</span>
          <button
            type="button"
            class="toast__close"
            aria-label="Dismiss"
            (click)="toasts.dismiss(toast.id)"
          >
            &times;
          </button>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .toasts {
        position: fixed;
        right: 16px;
        bottom: 16px;
        z-index: 100;
        display: flex;
        flex-direction: column;
        gap: 8px;
        max-width: min(360px, calc(100vw - 32px));
      }

      .toast {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        padding: 11px 14px;
        border: 1px solid var(--border);
        border-radius: var(--radius-sm);
        background: var(--surface);
        box-shadow: var(--shadow);
        font-size: 14px;
      }

      .toast--success {
        border-left: 3px solid var(--success);
      }

      .toast--error {
        border-left: 3px solid var(--danger);
      }

      .toast--info {
        border-left: 3px solid var(--accent);
      }

      .toast__close {
        border: none;
        background: none;
        color: var(--text-muted);
        font-size: 18px;
        line-height: 1;
        cursor: pointer;
      }
    `,
  ],
})
export class ToastContainerComponent {
  protected readonly toasts = inject(ToastService);
}
