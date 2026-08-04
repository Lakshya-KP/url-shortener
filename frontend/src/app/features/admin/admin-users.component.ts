import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs';

import { PaginationMeta } from '../../core/models/api.model';
import { Role, User } from '../../core/models/user.model';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { UserService } from '../../core/services/user.service';

@Component({
  selector: 'app-admin-users',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, DatePipe],
  template: `
    <div class="head">
      <div>
        <h1>Users</h1>
        <p class="muted">{{ meta()?.total ?? 0 }} registered</p>
      </div>
    </div>

    <div class="card filters">
      <input
        class="input filters__search"
        type="search"
        placeholder="Search by name or email"
        [formControl]="search"
      />
      <select class="select filters__select" [value]="role()" (change)="setRole($event)">
        <option value="all">All roles</option>
        <option value="USER">Users</option>
        <option value="ADMIN">Admins</option>
      </select>
    </div>

    @if (loading()) {
      <p class="empty">Loading…</p>
    } @else if (users().length === 0) {
      <div class="card empty">No users match.</div>
    } @else {
      <div class="card">
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Links</th>
                <th>Joined</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              @for (user of users(); track user.id) {
                <tr>
                  <td>
                    {{ user.name }}
                    @if (user.id === auth.user()?.id) {
                      <span class="badge badge--muted">You</span>
                    }
                  </td>
                  <td class="muted">{{ user.email }}</td>
                  <td>
                    <span
                      class="badge"
                      [class.badge--success]="user.role === 'ADMIN'"
                      [class.badge--muted]="user.role === 'USER'"
                    >
                      {{ user.role }}
                    </span>
                  </td>
                  <td>{{ user._count?.urls ?? 0 }}</td>
                  <td class="muted">{{ user.createdAt | date: 'mediumDate' }}</td>
                  <td>
                    <!-- The API rejects self-targeted role and delete calls;
                         hiding them keeps the UI honest about that. -->
                    @if (user.id !== auth.user()?.id) {
                      <div class="actions">
                        <button
                          type="button"
                          class="btn btn--ghost btn--sm"
                          (click)="toggleRole(user)"
                        >
                          {{ user.role === 'ADMIN' ? 'Make user' : 'Make admin' }}
                        </button>
                        <button
                          type="button"
                          class="btn btn--danger btn--sm"
                          (click)="remove(user)"
                        >
                          Delete
                        </button>
                      </div>
                    }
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
export class AdminUsersComponent {
  private readonly users$ = inject(UserService);
  private readonly toasts = inject(ToastService);

  protected readonly auth = inject(AuthService);

  protected readonly search = new FormControl('', { nonNullable: true });
  protected readonly role = signal<'all' | Role>('all');
  protected readonly page = signal(1);

  protected readonly users = signal<User[]>([]);
  protected readonly meta = signal<PaginationMeta | null>(null);
  protected readonly loading = signal(true);

  constructor() {
    this.search.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe(() => {
        this.page.set(1);
        this.load();
      });

    this.load();
  }

  protected setRole(event: Event): void {
    this.role.set((event.target as HTMLSelectElement).value as 'all' | Role);
    this.page.set(1);
    this.load();
  }

  protected goTo(page: number): void {
    this.page.set(page);
    this.load();
  }

  protected toggleRole(user: User): void {
    const next: Role = user.role === 'ADMIN' ? 'USER' : 'ADMIN';

    this.users$.updateRole(user.id, next).subscribe({
      next: (updated) => {
        this.users.update((all) =>
          all.map((item) => (item.id === updated.id ? { ...item, ...updated } : item)),
        );
        this.toasts.success(`${updated.name} is now ${next.toLowerCase()}`);
      },
      error: (err) => this.toasts.fromHttpError(err, 'Could not change role'),
    });
  }

  protected remove(user: User): void {
    const confirmed = window.confirm(
      `Delete ${user.email}? Their links and analytics go with them.`,
    );

    if (!confirmed) {
      return;
    }

    this.users$.remove(user.id).subscribe({
      next: () => {
        this.toasts.success('User deleted');
        this.load();
      },
      error: (err) => this.toasts.fromHttpError(err, 'Could not delete user'),
    });
  }

  private load(): void {
    this.loading.set(true);

    this.users$
      .list({
        page: this.page(),
        limit: 20,
        search: this.search.value.trim() || undefined,
        role: this.role(),
      })
      .subscribe({
        next: (result) => {
          this.users.set(result.items);
          this.meta.set(result.meta);
          this.loading.set(false);
        },
        error: (err) => {
          this.toasts.fromHttpError(err, 'Could not load users');
          this.loading.set(false);
        },
      });
  }
}
