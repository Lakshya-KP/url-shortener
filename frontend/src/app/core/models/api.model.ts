export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  meta: PaginationMeta;
}

/** Shape the API returns when Zod validation rejects a body or query. */
export interface ValidationErrorResponse {
  success: false;
  message: string;
  errors?: Record<string, string[]>;
}
