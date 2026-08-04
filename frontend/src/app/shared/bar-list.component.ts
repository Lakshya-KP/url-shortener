import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { BreakdownItem } from '../core/models/analytics.model';

@Component({
  selector: 'app-bar-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (items().length === 0) {
      <p class="empty">No data yet.</p>
    } @else {
      <ul class="bars">
        @for (row of rows(); track row.value) {
          <li class="bars__row">
            <div class="bars__fill" [style.width.%]="row.percent"></div>
            <span class="bars__label" [title]="row.value">{{ row.value }}</span>
            <span class="bars__count">{{ row.clicks }}</span>
          </li>
        }
      </ul>
    }
  `,
  styles: [
    `
      .bars {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .bars__row {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 7px 10px;
        border-radius: var(--radius-sm);
        background: var(--surface-alt);
        overflow: hidden;
      }

      .bars__fill {
        position: absolute;
        inset: 0 auto 0 0;
        background: var(--accent-soft);
      }

      .bars__label,
      .bars__count {
        position: relative;
        font-size: 13px;
      }

      .bars__label {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .bars__count {
        font-variant-numeric: tabular-nums;
        font-weight: 600;
        flex-shrink: 0;
      }
    `,
  ],
})
export class BarListComponent {
  readonly items = input.required<BreakdownItem[]>();

  /** Bars are scaled against the largest row so the top entry always fills. */
  protected readonly rows = computed(() => {
    const items = this.items();
    const max = Math.max(...items.map((item) => item.clicks), 1);

    return items.map((item) => ({
      ...item,
      percent: (item.clicks / max) * 100,
    }));
  });
}
