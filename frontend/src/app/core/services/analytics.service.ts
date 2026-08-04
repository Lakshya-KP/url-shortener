import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api.model';
import {
  AnalyticsOverview,
  AnalyticsRange,
  Breakdown,
  BreakdownDimension,
  LinkAnalyticsSummary,
  RecentClick,
  Timeseries,
} from '../models/analytics.model';

@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private readonly http = inject(HttpClient);
  private readonly urls = `${environment.apiUrl}/urls`;
  private readonly analytics = `${environment.apiUrl}/analytics`;

  overview(range: AnalyticsRange = '7d'): Observable<AnalyticsOverview> {
    return this.http
      .get<ApiResponse<AnalyticsOverview>>(`${this.analytics}/overview`, {
        params: new HttpParams().set('range', range),
      })
      .pipe(map((res) => res.data));
  }

  summary(linkId: number): Observable<LinkAnalyticsSummary> {
    return this.http
      .get<ApiResponse<LinkAnalyticsSummary>>(`${this.urls}/${linkId}/analytics`)
      .pipe(map((res) => res.data));
  }

  timeseries(linkId: number, range: AnalyticsRange = '7d'): Observable<Timeseries> {
    return this.http
      .get<ApiResponse<Timeseries>>(`${this.urls}/${linkId}/analytics/timeseries`, {
        params: new HttpParams().set('range', range),
      })
      .pipe(map((res) => res.data));
  }

  breakdown(
    linkId: number,
    by: BreakdownDimension,
    limit = 10,
  ): Observable<Breakdown> {
    return this.http
      .get<ApiResponse<Breakdown>>(`${this.urls}/${linkId}/analytics/breakdown`, {
        params: new HttpParams().set('by', by).set('limit', limit),
      })
      .pipe(map((res) => res.data));
  }

  recentClicks(linkId: number, limit = 20): Observable<RecentClick[]> {
    return this.http
      .get<ApiResponse<RecentClick[]>>(`${this.urls}/${linkId}/analytics/clicks`, {
        params: new HttpParams().set('limit', limit),
      })
      .pipe(map((res) => res.data));
  }
}
