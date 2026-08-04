import { Routes } from '@angular/router';

import { adminGuard, authGuard, guestGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    title: 'Sign in',
    loadComponent: () =>
      import('./features/auth/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    title: 'Create account',
    loadComponent: () =>
      import('./features/auth/register.component').then((m) => m.RegisterComponent),
  },
  {
    // Public: this is where the API sends visitors hitting a protected code.
    path: 'unlock/:shortCode',
    title: 'Protected link',
    loadComponent: () =>
      import('./features/unlock/unlock.component').then((m) => m.UnlockComponent),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./layout/shell.component').then((m) => m.ShellComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        title: 'Dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard.component').then(
            (m) => m.DashboardComponent,
          ),
      },
      {
        path: 'links',
        title: 'Links',
        loadComponent: () =>
          import('./features/links/link-list.component').then((m) => m.LinkListComponent),
      },
      {
        path: 'links/new',
        title: 'New link',
        loadComponent: () =>
          import('./features/links/link-form.component').then((m) => m.LinkFormComponent),
      },
      {
        // Declared before links/:id so "new" is never read as an id.
        path: 'links/:id/edit',
        title: 'Edit link',
        loadComponent: () =>
          import('./features/links/link-form.component').then((m) => m.LinkFormComponent),
      },
      {
        path: 'links/:id',
        title: 'Link analytics',
        loadComponent: () =>
          import('./features/links/link-detail.component').then(
            (m) => m.LinkDetailComponent,
          ),
      },
      {
        path: 'account',
        title: 'Account',
        loadComponent: () =>
          import('./features/account/account.component').then((m) => m.AccountComponent),
      },
      {
        path: 'admin/users',
        canActivate: [adminGuard],
        title: 'Users',
        loadComponent: () =>
          import('./features/admin/admin-users.component').then(
            (m) => m.AdminUsersComponent,
          ),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
