import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ApiResponse, PaginatedResponse, PaginationMeta } from '../models/api.model';
import {
  AliasAvailability,
  CreateLinkPayload,
  LinkPreview,
  ListLinksQuery,
  ShortLink,
  UnlockResult,
  UpdateLinkPayload,
} from '../models/url.model';

export interface LinkPage {
  items: ShortLink[];
  meta: PaginationMeta;
}

/** Drops empty values so the API applies its own defaults. */
function toParams(query: Record<string, unknown>): HttpParams {
  let params = new HttpParams();

  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') {
      params = params.set(key, String(value));
    }
  }

  return params;
}

@Injectable({ providedIn: 'root' })
export class LinkService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/urls`;
  private readonly publicBase = `${environment.apiUrl}/links`;

  list(query: ListLinksQuery = {}): Observable<LinkPage> {
    return this.http
      .get<PaginatedResponse<ShortLink>>(this.base, {
        params: toParams(query as Record<string, unknown>),
      })
      .pipe(map((res) => ({ items: res.data, meta: res.meta })));
  }

  get(id: number): Observable<ShortLink> {
    return this.http
      .get<ApiResponse<ShortLink>>(`${this.base}/${id}`)
      .pipe(map((res) => res.data));
  }

  create(payload: CreateLinkPayload): Observable<ShortLink> {
    return this.http
      .post<ApiResponse<ShortLink>>(this.base, payload)
      .pipe(map((res) => res.data));
  }

  update(id: number, payload: UpdateLinkPayload): Observable<ShortLink> {
    return this.http
      .patch<ApiResponse<ShortLink>>(`${this.base}/${id}`, payload)
      .pipe(map((res) => res.data));
  }

  remove(id: number): Observable<unknown> {
    return this.http.delete<ApiResponse<null>>(`${this.base}/${id}`);
  }

  checkAlias(alias: string): Observable<AliasAvailability> {
    return this.http
      .get<ApiResponse<AliasAvailability>>(`${this.base}/alias-available`, {
        params: toParams({ alias }),
      })
      .pipe(map((res) => res.data));
  }

  preview(shortCode: string): Observable<LinkPreview> {
    return this.http
      .get<ApiResponse<LinkPreview>>(`${this.publicBase}/${shortCode}/preview`)
      .pipe(map((res) => res.data));
  }

  unlock(shortCode: string, password: string): Observable<UnlockResult> {
    return this.http
      .post<ApiResponse<UnlockResult>>(`${this.publicBase}/${shortCode}/unlock`, {
        password,
      })
      .pipe(map((res) => res.data));
  }
}
