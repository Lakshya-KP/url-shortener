import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ApiResponse, PaginatedResponse, PaginationMeta } from '../models/api.model';
import {
  ChangePasswordPayload,
  Role,
  UpdateProfilePayload,
  User,
} from '../models/user.model';

export interface ListUsersQuery {
  page?: number;
  limit?: number;
  search?: string;
  role?: 'all' | Role;
  sortBy?: 'createdAt' | 'name' | 'email';
  sortOrder?: 'asc' | 'desc';
}

export interface UserPage {
  items: User[];
  meta: PaginationMeta;
}

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/users`;

  me(): Observable<User> {
    return this.http
      .get<ApiResponse<User>>(`${this.base}/me`)
      .pipe(map((res) => res.data));
  }

  updateProfile(payload: UpdateProfilePayload): Observable<User> {
    return this.http
      .patch<ApiResponse<User>>(`${this.base}/me`, payload)
      .pipe(map((res) => res.data));
  }

  changePassword(payload: ChangePasswordPayload): Observable<unknown> {
    return this.http.patch<ApiResponse<null>>(`${this.base}/me/password`, payload);
  }

  deleteAccount(): Observable<unknown> {
    return this.http.delete<ApiResponse<null>>(`${this.base}/me`);
  }

  list(query: ListUsersQuery = {}): Observable<UserPage> {
    let params = new HttpParams();

    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, String(value));
      }
    }

    return this.http
      .get<PaginatedResponse<User>>(this.base, { params })
      .pipe(map((res) => ({ items: res.data, meta: res.meta })));
  }

  updateRole(id: number, role: Role): Observable<User> {
    return this.http
      .patch<ApiResponse<User>>(`${this.base}/${id}/role`, { role })
      .pipe(map((res) => res.data));
  }

  remove(id: number): Observable<unknown> {
    return this.http.delete<ApiResponse<null>>(`${this.base}/${id}`);
  }
}
