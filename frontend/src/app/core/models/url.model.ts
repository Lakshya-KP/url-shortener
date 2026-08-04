export interface ShortLink {
  id: number;
  shortCode: string;
  originalUrl: string;
  title: string | null;
  expiresAt: string | null;
  isActive: boolean;
  clickCount: number;
  lastClickedAt: string | null;
  userId: number;
  createdAt: string;
  updatedAt: string;
  shortUrl: string;
  hasPassword: boolean;
  isExpired: boolean;
}

export interface CreateLinkPayload {
  originalUrl: string;
  title?: string;
  customAlias?: string;
  expiresAt?: string;
  password?: string;
}

/** `null` clears a value; omitting the key leaves it untouched. */
export interface UpdateLinkPayload {
  originalUrl?: string;
  title?: string | null;
  expiresAt?: string | null;
  isActive?: boolean;
  password?: string | null;
}

export type LinkStatusFilter = 'all' | 'active' | 'inactive' | 'expired';

export type LinkSortField =
  | 'createdAt'
  | 'updatedAt'
  | 'clickCount'
  | 'lastClickedAt'
  | 'title';

export interface ListLinksQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: LinkStatusFilter;
  sortBy?: LinkSortField;
  sortOrder?: 'asc' | 'desc';
}

export interface AliasAvailability {
  alias: string;
  available: boolean;
  reason: string | null;
}

export interface LinkPreview {
  shortCode: string;
  title: string | null;
  requiresPassword: boolean;
  originalUrl: string | null;
  createdAt: string;
  expiresAt: string | null;
}

export interface UnlockResult {
  shortCode: string;
  originalUrl: string;
}
