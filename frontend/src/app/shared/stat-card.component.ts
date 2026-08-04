import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-stat-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="stat">
      <span class="stat__label">{{ label() }}</span>
      <strong class="stat__value">{{ value() }}</strong>
      @if (hint()) {
        <span class="stat__hint">{{ hint() }}</span>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .stat {
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 16px 18px;
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: var(--radius);
        box-shadow: var(--shadow);
      }

      .stat__label {
        font-size: 12px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: var(--text-muted);
      }

      .stat__value {
        font-size: 26px;
        font-weight: 650;
        font-variant-numeric: tabular-nums;
      }

      .stat__hint {
        font-size: 12px;
        color: var(--text-muted);
      }
    `,
  ],
})
export class StatCardComponent {
  readonly label = input.required<string>();
  readonly value = input.required<string | number>();
  readonly hint = input<string | null>(null);
}
