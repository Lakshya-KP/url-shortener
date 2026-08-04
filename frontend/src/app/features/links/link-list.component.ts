import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { PaginationMeta } from '../../core/models/api.model';
import {
  LinkSortField,
  LinkStatusFilter,
  ShortLink,
} from '../../core/models/url.model';
import { LinkService } from '../../core/services/link.service';
import { ToastService } from '../../core/services/toast.service';
import { CopyButtonComponent } from '../../shared/copy-button.component';

@Component({
  selector: 'app-link-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ReactiveFormsModule, DatePipe, DecimalPipe, CopyButtonComponent],
  template: `
    <div class="head">
      <div>
        <h1>Links</h1>
        <p class="muted">{{ meta()?.total ?? 0 }} total</p>
      </div>
      <a class="btn" routerLink="/links/new">New link</a>
    </div>

    <div class="card filters">
      <input
        class="input filters__search"
        type="search"
        placeholder="Search by title, code or destination"
        [formControl]="search"
      />

      <select
        class="select filters__select"
        [value]="status()"
        (change)="setStatus($event)"
      >
        <option value="all">All statuses</option>
        <option value="active">Active</option>
        <option value="inactive">Disabled</option>
        <option value="expired">Expired</option>
      </select>

      <select class="select filters__select" [value]="sortBy()" (change)="setSort($event)">
        <option value="createdAt">Newest first</option>
        <option value="clickCount">Most clicks</option>
        <option value="lastClickedAt">Recently clicked</option>
        <option value="title">Title</option>
      </select>
    </div>

    @if (loading()) {
      <p class="empty">Loading…</p>
    } @else if (links().length === 0) {
      <div class="card empty">
        No links match. <a routerLink="/links/new">Create one.</a>
      </div>
    } @else {
      <div class="card">
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Short link</th>
                <th>Destination</th>
                <th>Status</th>
                <th>Clicks</th>
                <th>Created</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              @for (link of links(); track link.id) {
                <tr>
                  <td>
                    <a [routerLink]="['/links', link.id]" class="code">
                      /{{ link.shortCode }}
                    </a>
                    @if (link.title) {
                      <div class="muted cell__sub">{{ link.title }}</div>
                    }
                  </td>
                  <td class="cell__url" [title]="link.originalUrl">
                    {{ link.originalUrl }}
                  </td>
                  <td>
                    @if (link.isExpired) {
                      <span class="badge badge--warning">Expired</span>
                    } @else if (!link.isActive) {
                      <span class="badge badge--muted">Disabled</span>
                    } @else {
                      <span class="badge badge--success">Active</span>
                    }
                    @if (link.hasPassword) {
                      <span class="badge badge--muted">Locked</span>
                    }
                  </td>
                  <td>{{ link.clickCount | number }}</td>
                  <td class="muted">{{ link.createdAt | date: 'mediumDate' }}</td>
                  <td>
                    <div class="actions">
                      <app-copy-button [value]="link.shortUrl" />
                      <a class="btn btn--ghost btn--sm" [routerLink]="['/links', link.id, 'edit']">
                        Edit
                      </a>
                      <button
                        type="button"
                        class="btn btn--ghost btn--sm"
                        (click)="toggleActive(link)"
                      >
                        {{ link.isActive ? 'Disable' : 'Enable' }}
                      </button>
                      <button
                        type="button"
                        class="btn btn--danger btn--sm"
                        (click)="remove(link)"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      @if (meta(); as pagination) {
        @if (pagination.totalPages > 1) {
          <div class="pager">
            <button
              type="button"
              class="btn btn--ghost btn--sm"
              [disabled]="!pagination.hasPreviousPage"
              (click)="goTo(pagination.page - 1)"
            >
              Previous
            </button>
            <span class="muted">
              Page {{ pagination.page }} of {{ pagination.totalPages }}
            </span>
            <button
              type="button"
              class="btn btn--ghost btn--sm"
              [disabled]="!pagination.hasNextPage"
              (click)="goTo(pagination.page + 1)"
            >
              Next
            </button>
          </div>
        }
      }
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

      .filters {
        display: flex;
        gap: 10px;
        flex-wrap: wrap;
        margin-bottom: 14px;
        padding: 14px;
      }

      .filters__search {
        flex: 1 1 260px;
      }

      .filters__select {
        flex: 0 1 180px;
      }

      .code {
        font-family: ui-monospace, 'SFMono-Regular', Menlo, monospace;
        font-size: 13px;
      }

      .cell__sub {
        font-size: 12px;
      }

      .cell__url {
        max-width: 280px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .actions {
        display: flex;
        gap: 6px;
        justify-content: flex-end;
      }

      .pager {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 14px;
        margin-top: 16px;
        font-size: 14px;
      }
    `,
  ],
})
export class LinkListComponent {
  private readonly links$ = inject(LinkService);
  private readonly toasts = inject(ToastService);

  protected readonly search = new FormControl('', { nonNullable: true });
  protected readonly status = signal<LinkStatusFilter>('all');
  protected readonly sortBy = signal<LinkSortField>('createdAt');
  protected readonly page = signal(1);

  protected readonly links = signal<ShortLink[]>([]);
  protected readonly meta = signal<PaginationMeta | null>(null);
  protected readonly loading = signal(true);

  constructor() {
    // Debounced so typing a query does not fire a request per keystroke.
    this.search.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe(() => {
        this.page.set(1);
        this.load();
      });

    this.load();
  }

  protected setStatus(event: Event): void {
    this.status.set((event.target as HTMLSelectElement).value as LinkStatusFilter);
    this.page.set(1);
    this.load();
  }

  protected setSort(event: Event): void {
    this.sortBy.set((event.target as HTMLSelectElement).value as LinkSortField);
    this.page.set(1);
    this.load();
  }

  protected goTo(page: number): void {
    this.page.set(page);
    this.load();
  }

  protected toggleActive(link: ShortLink): void {
    this.links$.update(link.id, { isActive: !link.isActive }).subscribe({
      next: (updated) => {
        this.links.update((all) =>
          all.map((item) => (item.id === updated.id ? updated : item)),
        );
        this.toasts.success(updated.isActive ? 'Link enabled' : 'Link disabled');
      },
      error: (err) => this.toasts.fromHttpError(err, 'Could not update link'),
    });
  }

  protected remove(link: ShortLink): void {
    const confirmed = window.confirm(
      `Delete /${link.shortCode}? Its click history goes with it.`,
    );

    if (!confirmed) {
      return;
    }

    this.links$.remove(link.id).subscribe({
      next: () => {
        this.toasts.success('Link deleted');
        this.load();
      },
      error: (err) => this.toasts.fromHttpError(err, 'Could not delete link'),
    });
  }

  private load(): void {
    this.loading.set(true);

    this.links$
      .list({
        page: this.page(),
        limit: 20,
        search: this.search.value.trim() || undefined,
        status: this.status(),
        sortBy: this.sortBy(),
        sortOrder: this.sortBy() === 'title' ? 'asc' : 'desc',
      })
      .subscribe({
        next: (result) => {
          this.links.set(result.items);
          this.meta.set(result.meta);
          this.loading.set(false);
        },
        error: (err) => {
          this.toasts.fromHttpError(err, 'Could not load links');
          this.loading.set(false);
        },
      });
  }
}
