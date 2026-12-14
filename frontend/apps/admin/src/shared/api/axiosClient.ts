import { createAuthenticatedApiClient } from '@thunderfood/api';
import { useAuthStore, type User } from '@/app/store/authStore';
import { useForbiddenNoticeStore } from '@/shared/stores/forbiddenNoticeStore';

export const LOCKED_ACCOUNT_NOTICE_KEY = 'thunderfood_admin_locked_notice';

const client = createAuthenticatedApiClient<User>({
  baseUrlOptions: {
    viteApiUrl: import.meta.env.VITE_API_URL,
    viteApiBaseUrl: import.meta.env.VITE_API_BASE_URL,
    isProd: import.meta.env.PROD,
    includeV1: true,
  },
  getAccessToken: () => useAuthStore.getState().accessToken,
  isAuthenticated: () => useAuthStore.getState().isAuthenticated,
  getRefreshPayload: () => ({ rememberMe: false }),
  onTokenRefreshed: (data) => {
    useAuthStore.getState().login(data.user, data.token);
  },
  onLogout: () => useAuthStore.getState().logout(),
  lockedAccountNoticeKey: LOCKED_ACCOUNT_NOTICE_KEY,
  onForbidden: (message) => {
    useForbiddenNoticeStore.getState().showForbidden(message);
  },
  onRateLimit: (rateLimitMsg) => {
    useForbiddenNoticeStore.getState().showForbidden(rateLimitMsg);
  },
});

export const axiosClient = client.axiosClient;
export const ensureCsrfToken = client.ensureCsrfToken;
