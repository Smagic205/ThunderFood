import axios, { type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';
import {
  createCsrfCoordinator,
  extractRateLimitMessage,
  isMutatingHttpMethod,
  resolveApiBaseUrl,
  type CsrfCoordinator,
  type ResolveApiBaseUrlOptions,
} from './index';

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
  _csrfRetry?: boolean;
}

export interface CreateAuthenticatedApiClientOptions<TUser> {
  baseUrlOptions: ResolveApiBaseUrlOptions;
  getAccessToken: () => string | null;
  isAuthenticated: () => boolean;
  getRefreshPayload?: () => Record<string, unknown>;
  onTokenRefreshed: (data: { token: string; user: TUser }) => void;
  onLogout: () => void;
  lockedAccountNoticeKey: string;
  loginPath?: string;
  onLockedOnLoginPage?: (message: string) => void;
  onForbidden?: (message: string, context: { isAuthRoute: boolean }) => void;
  onRateLimit?: (message: string) => void;
}

export interface AuthenticatedApiClientResult {
  axiosClient: AxiosInstance;
  csrfCoordinator: CsrfCoordinator;
  ensureCsrfToken: (forceRefresh?: boolean) => Promise<string | null>;
  baseURL: string;
}

export function createAuthenticatedApiClient<TUser>(
  options: CreateAuthenticatedApiClientOptions<TUser>
): AuthenticatedApiClientResult {
  const baseURL = resolveApiBaseUrl(options.baseUrlOptions);
  const authPrefix = options.baseUrlOptions.includeV1 ? '/auth' : '/v1/auth';
  const csrfEndpoint = `${authPrefix}/csrf`;
  const refreshEndpoint = `${authPrefix}/refresh-token`;
  const authRouteSegment = `${authPrefix}/`;
  const loginPath = options.loginPath || '/login';

  const csrfCoordinator = createCsrfCoordinator({
    fetchToken: async () => {
      const res = await axios.get<{ data?: { token?: string } }>(`${baseURL}${csrfEndpoint}`, {
        withCredentials: true,
      });
      const headerToken = res.headers?.['x-csrf-token'] || res.headers?.['X-CSRF-TOKEN'];
      if (typeof headerToken === 'string' && headerToken.trim()) {
        return headerToken.trim();
      }
      return res.data?.data?.token || null;
    },
  });

  const ensureCsrfToken = (forceRefresh = false) => csrfCoordinator.ensureToken(forceRefresh);

  const axiosClient = axios.create({
    baseURL,
    withCredentials: true,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  axiosClient.interceptors.request.use(
    async (config) => {
      config.withCredentials = true;

      const token = options.getAccessToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }

      const url = config.url || '';
      if (isMutatingHttpMethod(config.method) && !url.includes(csrfEndpoint)) {
        const csrfToken = await csrfCoordinator.ensureToken();
        if (csrfToken) {
          config.headers['X-XSRF-TOKEN'] = csrfToken;
        }
      }

      return config;
    },
    (error) => Promise.reject(error)
  );

  let refreshTokenPromise: Promise<{ token: string; user: TUser }> | null = null;

  axiosClient.interceptors.response.use(
    (response) => {
      csrfCoordinator.captureFromHeaders(response.headers as Record<string, unknown>);
      return response;
    },
    async (error) => {
      csrfCoordinator.captureFromHeaders(error.response?.headers as Record<string, unknown>);
      const originalRequest = error.config as RetryableRequestConfig | undefined;

      if (
        error.response?.status === 403 &&
        error.response?.data?.data === 'CSRF_INVALID' &&
        originalRequest &&
        !originalRequest._csrfRetry
      ) {
        originalRequest._csrfRetry = true;
        const freshCsrf = await csrfCoordinator.ensureToken(true);
        if (freshCsrf) {
          originalRequest.headers.set('X-XSRF-TOKEN', freshCsrf);
          return axiosClient(originalRequest);
        }
      }

      const isAuthRoute = Boolean(originalRequest?.url?.includes(authRouteSegment));

      if (error.response?.status === 401 && originalRequest && !originalRequest._retry && !isAuthRoute) {
        originalRequest._retry = true;

        if (!options.isAuthenticated()) {
          options.onLogout();
          window.location.href = loginPath;
          return Promise.reject(error);
        }

        try {
          if (!refreshTokenPromise) {
            refreshTokenPromise = (async () => {
              const csrfToken = await csrfCoordinator.ensureToken();
              const refreshBody = options.getRefreshPayload ? options.getRefreshPayload() : {};
              const res = await axios.post<{ data: { token: string; user: TUser } }>(
                `${baseURL}${refreshEndpoint}`,
                refreshBody,
                {
                  withCredentials: true,
                  headers: {
                    'Content-Type': 'application/json',
                    ...(csrfToken ? { 'X-XSRF-TOKEN': csrfToken } : {}),
                  },
                }
              );
              csrfCoordinator.captureFromHeaders(res.headers as Record<string, unknown>);
              return res.data.data;
            })().finally(() => {
              refreshTokenPromise = null;
            });
          }

          const data = await refreshTokenPromise;
          options.onTokenRefreshed(data);

          originalRequest.headers.set('Authorization', `Bearer ${data.token}`);
          return axiosClient(originalRequest);
        } catch (refreshError) {
          options.onLogout();
          window.location.href = loginPath;
          return Promise.reject(refreshError);
        }
      }

      if (error.response?.data?.message) {
        error.message = error.response.data.message;
      }

      if (error.response?.status === 403) {
        const message: string =
          error.response?.data?.message || 'Bạn không có quyền thực hiện thao tác này';
        const isLockedError =
          message.toLowerCase().includes('khóa') || error.response?.data?.code === 'ACCOUNT_LOCKED';

        if (isLockedError && !isAuthRoute) {
          try {
            sessionStorage.setItem(options.lockedAccountNoticeKey, message);
          } catch {
            // Bỏ qua lỗi storage nếu trình duyệt chặn
          }
          options.onLogout();
          if (window.location.pathname !== loginPath) {
            window.location.href = loginPath;
          } else {
            options.onLockedOnLoginPage?.(message);
          }
          return Promise.reject(error);
        }

        options.onForbidden?.(message, { isAuthRoute });
      }

      const rateLimitMsg = extractRateLimitMessage(error);
      if (rateLimitMsg) {
        error.message = rateLimitMsg;
        options.onRateLimit?.(rateLimitMsg);
      }

      return Promise.reject(error);
    }
  );

  return {
    axiosClient,
    csrfCoordinator,
    ensureCsrfToken,
    baseURL,
  };
}
