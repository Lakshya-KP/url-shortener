import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AnalyticsOverview, AnalyticsRange } from '../../core/models/analytics.model';
import { AnalyticsService } from '../../core/services/analytics.service';
import { ToastService } from '../../core/services/toast.service';
import { BarListComponent } from '../../shared/bar-list.component';
import { LineChartComponent } from '../../shared/line-chart.component';
import { StatCardComponent } from '../../shared/stat-card.component';

const RANGES: AnalyticsRange[] = ['24h', '7d', '30d', '90d', 'all'];

@Component({
  selector: 'app-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    DatePipe,
    DecimalPipe,
    StatCardComponent,
    LineChartComponent,
    BarListComponent,
  ],
  template: `
    <div class="head">
      <div>
        <h1>Dashboard</h1>
        <p class="muted">Traffic across all of your links.</p>
      </div>
      <a class="btn" routerLink="/links/new">New link</a>
    </div>

    @if (loading()) {
      <p class="empty">Loading…</p>
    } @else if (overview(); as data) {
      <section class="stats">
        <app-stat-card label="Links" [value]="data.totals.links" />
        <app-stat-card
          label="Active"
          [value]="data.totals.activeLinks"
          [hint]="data.totals.links - data.totals.activeLinks + ' inactive or expired'"
        />
        <app-stat-card
          label="Total clicks"
          [value]="(data.totals.totalClicks | number) ?? '0'"
        />
        <app-stat-card
          label="Unique visitors"
          [value]="(data.totals.uniqueVisitors | number) ?? '0'"
        />
      </section>

      <section class="card panel">
        <div class="panel__head">
          <h2>Clicks over time</h2>
          <div class="ranges">
            @for (option of ranges; track option) {
              <button
                type="button"
                class="ranges__btn"
                [class.ranges__btn--active]="option === range()"
                (click)="selectRange(option)"
              >
                {{ option }}
              </button>
            }
          </div>
        </div>
        <app-line-chart [points]="data.timeseries.points" />
      </section>

      <div class="grid">
        <section class="card">
          <h2>Countries</h2>
          <app-bar-list [items]="data.countries" />
        </section>

        <section class="card">
          <h2>Devices</h2>
          <app-bar-list [items]="data.devices" />
        </section>

        <section class="card">
          <h2>Referrers</h2>
          <app-bar-list [items]="data.referrers" />
        </section>
      </div>

      <section class="card">
        <h2>Top links</h2>
        @if (data.topLinks.length === 0) {
          <p class="empty">
            No links yet. <a routerLink="/links/new">Create your first one.</a>
          </p>
        } @else {
          <div class="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Link</th>
                  <th>Destination</th>
                  <th>Clicks</th>
                  <th>Last click</th>
                </tr>
              </thead>
              <tbody>
                @for (link of data.topLinks; track link.id) {
                  <tr>
                    <td>
                      <a [routerLink]="['/links', link.id]">/{{ link.shortCode }}</a>
                      @if (link.title) {
                        <div class="muted cell__sub">{{ link.title }}</div>
                      }
                    </td>
                    <td class="cell__url" [title]="link.originalUrl">
                      {{ link.originalUrl }}
                    </td>
                    <td>{{ link.clickCount | number }}</td>
                    <td class="muted">
                      {{
                        link.lastClickedAt
                          ? (link.lastClickedAt | date: 'medium')
                          : 'Never'
                      }}
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    }
  `,
  styles: [
    `
      .head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 16px;
        margin-bottom: 22px;
      }

      .head h1 {
        font-size: 22px;
      }

      .head p {
        margin: 4px 0 0;
        font-size: 14px;
      }

      .stats {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
        gap: 14px;
        margin-bottom: 18px;
      }

      .panel {
        margin-bottom: 18px;
      }

      .panel__head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        flex-wrap: wrap;
        margin-bottom: 14px;
      }

      h2 {
        font-size: 15px;
        margin-bottom: 12px;
      }

      .panel__head h2 {
        margin-bottom: 0;
      }

      .ranges {
        display: flex;
        gap: 4px;
      }

      .ranges__btn {
        padding: 4px 10px;
        border: 1px solid var(--border);
        border-radius: var(--radius-sm);
        background: transparent;
        color: var(--text-muted);
        font-size: 12px;
        font-family: inherit;
        cursor: pointer;
      }

      .ranges__btn--active {
        background: var(--accent-soft);
        border-color: var(--accent);
        color: var(--accent);
      }

      .grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
        gap: 14px;
        margin-bottom: 18px;
      }

      .cell__sub {
        font-size: 12px;
      }

      .cell__url {
        max-width: 320px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    `,
  ],
})
export class DashboardComponent {
  private readonly analytics = inject(AnalyticsService);
  private readonly toasts = inject(ToastService);

  protected readonly ranges = RANGES;
  protected readonly range = signal<AnalyticsRange>('7d');
  protected readonly overview = signal<AnalyticsOverview | null>(null);
  protected readonly loading = signal(true);

  constructor() {
    this.load();
  }

  protected selectRange(range: AnalyticsRange): void {
    if (range === this.range()) {
      return;
    }

    this.range.set(range);
    this.load();
  }

  private load(): void {
    this.loading.set(true);

    this.analytics.overview(this.range()).subscribe({
      next: (data) => {
        this.overview.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.toasts.fromHttpError(err, 'Could not load dashboard');
        this.loading.set(false);
      },
    });
  }
}
