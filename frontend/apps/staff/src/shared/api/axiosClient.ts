import { createAuthenticatedApiClient, resolveApiBaseUrl } from '@thunderfood/api';
import { useAuthStore, type User } from '../../features/auth/store/authStore';
import { useForbiddenNoticeStore } from '../stores/forbiddenNoticeStore';

export const LOCKED_ACCOUNT_NOTICE_KEY = 'thunderfood_staff_locked_notice';

export const getBaseApiUrl = () =>
  resolveApiBaseUrl({
    viteApiUrl: import.meta.env.VITE_API_URL,
    viteApiBaseUrl: import.meta.env.VITE_API_BASE_URL,
    isProd: import.meta.env.PROD,
  });

const client = createAuthenticatedApiClient<User>({
  baseUrlOptions: {
    viteApiUrl: import.meta.env.VITE_API_URL,
    viteApiBaseUrl: import.meta.env.VITE_API_BASE_URL,
    isProd: import.meta.env.PROD,
  },
  getAccessToken: () => useAuthStore.getState().token,
  isAuthenticated: () => useAuthStore.getState().isAuthenticated,
  onTokenRefreshed: (data) => {
    if (data.user.role !== 'STAFF') {
      throw new Error('Not a staff');
    }
    useAuthStore.getState().setAuth(data.user, data.token);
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
export const csrfCoordinator = client.csrfCoordinator;
