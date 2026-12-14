export type UserRole = 'CUSTOMER' | 'ADMIN' | 'STAFF' | 'SHIPPER';

export type AccountStatus = 'ACTIVE' | 'LOCKED' | 'INACTIVE';

export type AuthProvider = 'LOCAL' | 'GOOGLE';

export interface PaginationInfo {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

export interface PageResponse<T> {
  content: T[];
  pagination: PaginationInfo;
}

export interface ApiEnvelope<T> {
  success?: boolean;
  status?: string | number;
  message: string;
  data: T;
}

export interface ForbiddenNoticeItem {
  id: string;
  message: string;
}
