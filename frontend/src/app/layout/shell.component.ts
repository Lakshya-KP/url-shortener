import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AuthService } from '../core/services/auth.service';

@Component({
  selector: 'app-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header class="topbar">
      <div class="topbar__inner">
        <a class="brand" routerLink="/dashboard">
          <span class="brand__mark">↗</span>
          <span>Shortly</span>
        </a>

        <nav class="nav">
          <a routerLink="/dashboard" routerLinkActive="nav__link--active" class="nav__link">
            Dashboard
          </a>
          <a routerLink="/links" routerLinkActive="nav__link--active" class="nav__link">
            Links
          </a>
          @if (auth.isAdmin()) {
            <a routerLink="/admin/users" routerLinkActive="nav__link--active" class="nav__link">
              Users
            </a>
          }
          <a routerLink="/account" routerLinkActive="nav__link--active" class="nav__link">
            Account
          </a>
        </nav>

        <div class="topbar__user">
          <span class="muted topbar__name">{{ auth.user()?.name }}</span>
          <button type="button" class="btn btn--ghost btn--sm" (click)="signOut()">
            Sign out
          </button>
        </div>
      </div>
    </header>

    <main class="page">
      <router-outlet />
    </main>
  `,
  styles: [
    `
      .topbar {
        position: sticky;
        top: 0;
        z-index: 20;
        background: var(--surface);
        border-bottom: 1px solid var(--border);
      }

      .topbar__inner {
        display: flex;
        align-items: center;
        gap: 24px;
        max-width: 1160px;
        margin: 0 auto;
        padding: 12px 24px;
      }

      .brand {
        display: flex;
        align-items: center;
        gap: 8px;
        font-weight: 650;
        color: var(--text);
        text-decoration: none;
        flex-shrink: 0;
      }

      .brand__mark {
        display: grid;
        place-items: center;
        width: 26px;
        height: 26px;
        border-radius: 7px;
        background: var(--accent);
        color: #fff;
        font-size: 14px;
      }

      .nav {
        display: flex;
        gap: 4px;
        flex: 1;
        overflow-x: auto;
      }

      .nav__link {
        padding: 6px 12px;
        border-radius: var(--radius-sm);
        color: var(--text-muted);
        font-size: 14px;
        font-weight: 500;
        text-decoration: none;
        white-space: nowrap;
      }

      .nav__link:hover {
        background: var(--surface-alt);
        color: var(--text);
        text-decoration: none;
      }

      .nav__link--active {
        background: var(--accent-soft);
        color: var(--accent);
      }

      .topbar__user {
        display: flex;
        align-items: center;
        gap: 12px;
        flex-shrink: 0;
      }

      .topbar__name {
        font-size: 14px;
      }

      .page {
        max-width: 1160px;
        margin: 0 auto;
        padding: 28px 24px 64px;
      }

      @media (max-width: 720px) {
        .topbar__inner {
          flex-wrap: wrap;
          gap: 12px;
        }

        .topbar__name {
          display: none;
        }
      }
    `,
  ],
})
export class ShellComponent {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected signOut(): void {
    this.auth.logout().subscribe(() => this.router.navigateByUrl('/login'));
  }
}
