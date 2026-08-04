import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import {
  AnalyticsRange,
  BreakdownItem,
  LinkAnalyticsSummary,
  RecentClick,
  Timeseries,
} from '../../core/models/analytics.model';
import { AnalyticsService } from '../../core/services/analytics.service';
import { ToastService } from '../../core/services/toast.service';
import { BarListComponent } from '../../shared/bar-list.component';
import { CopyButtonComponent } from '../../shared/copy-button.component';
import { LineChartComponent } from '../../shared/line-chart.component';
import { StatCardComponent } from '../../shared/stat-card.component';

const RANGES: AnalyticsRange[] = ['24h', '7d', '30d', '90d', 'all'];

@Component({
  selector: 'app-link-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    DatePipe,
    DecimalPipe,
    StatCardComponent,
    LineChartComponent,
    BarListComponent,
    CopyButtonComponent,
  ],
  template: `
    @if (summary(); as data) {
      <div class="head">
        <div class="head__main">
          <a class="muted back" routerLink="/links">← All links</a>
          <h1>{{ data.url?.title || '/' + (data.url?.shortCode ?? '') }}</h1>
          @if (data.url; as link) {
            <p class="target muted" [title]="link.originalUrl">→ {{ link.originalUrl }}</p>
            <div class="head__badges">
              @if (link.isExpired) {
                <span class="badge badge--warning">Expired</span>
              } @else if (!link.isActive) {
                <span class="badge badge--muted">Disabled</span>
              } @else {
                <span class="badge badge--success">Active</span>
              }
              @if (link.hasPassword) {
                <span class="badge badge--muted">Password protected</span>
              }
              @if (link.expiresAt) {
                <span class="badge badge--muted">
                  Expires {{ link.expiresAt | date: 'mediumDate' }}
                </span>
              }
            </div>
          }
        </div>

        <div class="head__actions">
          @if (data.url; as link) {
            <code class="short">{{ link.shortUrl }}</code>
            <app-copy-button [value]="link.shortUrl" />
            <a class="btn btn--ghost" [routerLink]="['/links', link.id, 'edit']">Edit</a>
          }
        </div>
      </div>

      <section class="stats">
        <app-stat-card label="Total clicks" [value]="(data.totalClicks | number) ?? '0'" />
        <app-stat-card
          label="Unique visitors"
          [value]="(data.uniqueVisitors | number) ?? '0'"
        />
        <app-stat-card label="Last 24 hours" [value]="(data.last24h | number) ?? '0'" />
        <app-stat-card label="Last 7 days" [value]="(data.last7d | number) ?? '0'" />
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
        @if (timeseries(); as series) {
          <app-line-chart [points]="series.points" />
        }
      </section>

      <div class="grid">
        <section class="card">
          <h2>Countries</h2>
          <app-bar-list [items]="countries()" />
        </section>
        <section class="card">
          <h2>Devices</h2>
          <app-bar-list [items]="devices()" />
        </section>
        <section class="card">
          <h2>Browsers</h2>
          <app-bar-list [items]="browsers()" />
        </section>
        <section class="card">
          <h2>Operating systems</h2>
          <app-bar-list [items]="operatingSystems()" />
        </section>
        <section class="card">
          <h2>Referrers</h2>
          <app-bar-list [items]="referrers()" />
        </section>
      </div>

      <section class="card">
        <h2>Recent clicks</h2>
        @if (recent().length === 0) {
          <p class="empty">No clicks recorded yet.</p>
        } @else {
          <div class="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>When</th>
                  <th>Location</th>
                  <th>Device</th>
                  <th>Browser</th>
                  <th>Referrer</th>
                </tr>
              </thead>
              <tbody>
                @for (click of recent(); track click.id) {
                  <tr>
                    <td class="muted">{{ click.createdAt | date: 'medium' }}</td>
                    <td>
                      {{ click.city || '—' }}{{ click.country ? ', ' + click.country : '' }}
                    </td>
                    <td>{{ click.deviceType }}</td>
                    <td>{{ click.browser || 'Unknown' }} · {{ click.os || 'Unknown' }}</td>
                    <td class="muted">{{ click.referrerHost || 'Direct' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    } @else if (loading()) {
      <p class="empty">Loading…</p>
    }
  `,
  styles: [
    `
      .head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 20px;
        flex-wrap: wrap;
        margin-bottom: 22px;
      }

      .back {
        font-size: 13px;
      }

      .head h1 {
        font-size: 22px;
        margin: 6px 0 0;
      }

      .target {
        margin: 4px 0 0;
        font-size: 14px;
        max-width: 520px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .head__badges {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
        margin-top: 10px;
      }

      .head__actions {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }

      .short {
        padding: 6px 10px;
        border: 1px solid var(--border);
        border-radius: var(--radius-sm);
        background: var(--surface-alt);
        font-size: 13px;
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
    `,
  ],
})
export class LinkDetailComponent {
  readonly id = input.required<string>();

  private readonly analytics = inject(AnalyticsService);
  private readonly toasts = inject(ToastService);

  protected readonly ranges = RANGES;
  protected readonly range = signal<AnalyticsRange>('7d');

  protected readonly summary = signal<LinkAnalyticsSummary | null>(null);
  protected readonly timeseries = signal<Timeseries | null>(null);
  protected readonly countries = signal<BreakdownItem[]>([]);
  protected readonly devices = signal<BreakdownItem[]>([]);
  protected readonly browsers = signal<BreakdownItem[]>([]);
  protected readonly operatingSystems = signal<BreakdownItem[]>([]);
  protected readonly referrers = signal<BreakdownItem[]>([]);
  protected readonly recent = signal<RecentClick[]>([]);
  protected readonly loading = signal(true);

  constructor() {
    effect(() => this.load(Number(this.id())));
  }

  protected selectRange(range: AnalyticsRange): void {
    if (range === this.range()) {
      return;
    }

    this.range.set(range);
    this.loadTimeseries(Number(this.id()));
  }

  private load(linkId: number): void {
    this.loading.set(true);

    // One barrier: the page has nothing useful to show until all panels resolve.
    forkJoin({
      summary: this.analytics.summary(linkId),
      timeseries: this.analytics.timeseries(linkId, this.range()),
      countries: this.analytics.breakdown(linkId, 'country'),
      devices: this.analytics.breakdown(linkId, 'device'),
      browsers: this.analytics.breakdown(linkId, 'browser'),
      operatingSystems: this.analytics.breakdown(linkId, 'os'),
      referrers: this.analytics.breakdown(linkId, 'referrer'),
      recent: this.analytics.recentClicks(linkId),
    }).subscribe({
      next: (result) => {
        this.summary.set(result.summary);
        this.timeseries.set(result.timeseries);
        this.countries.set(result.countries.items);
        this.devices.set(result.devices.items);
        this.browsers.set(result.browsers.items);
        this.operatingSystems.set(result.operatingSystems.items);
        this.referrers.set(result.referrers.items);
        this.recent.set(result.recent);
        this.loading.set(false);
      },
      error: (err) => {
        this.toasts.fromHttpError(err, 'Could not load link analytics');
        this.loading.set(false);
      },
    });
  }

  private loadTimeseries(linkId: number): void {
    this.analytics.timeseries(linkId, this.range()).subscribe({
      next: (series) => this.timeseries.set(series),
      error: (err) => this.toasts.fromHttpError(err, 'Could not load chart'),
    });
  }
}
