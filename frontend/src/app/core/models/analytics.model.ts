import { ShortLink } from './url.model';

export type AnalyticsRange = '24h' | '7d' | '30d' | '90d' | 'all';

export type BreakdownDimension =
  | 'country'
  | 'device'
  | 'browser'
  | 'os'
  | 'referrer';

export interface TimeseriesPoint {
  bucket: string;
  clicks: number;
  uniqueClicks: number;
}

export interface Timeseries {
  range: AnalyticsRange;
  granularity: 'hour' | 'day';
  points: TimeseriesPoint[];
}

export interface BreakdownItem {
  value: string;
  clicks: number;
}

export interface Breakdown {
  dimension: BreakdownDimension;
  items: BreakdownItem[];
}

export interface LinkAnalyticsSummary {
  url: ShortLink | null;
  totalClicks: number;
  uniqueVisitors: number;
  last24h: number;
  last7d: number;
  last30d: number;
  lastClickedAt: string | null;
}

export interface RecentClick {
  id: number;
  country: string | null;
  city: string | null;
  browser: string | null;
  os: string | null;
  deviceType: string;
  referrerHost: string | null;
  createdAt: string;
}

export interface AnalyticsOverview {
  totals: {
    links: number;
    activeLinks: number;
    totalClicks: number;
    uniqueVisitors: number;
  };
  topLinks: ShortLink[];
  timeseries: Timeseries;
  countries: BreakdownItem[];
  devices: BreakdownItem[];
  referrers: BreakdownItem[];
}
