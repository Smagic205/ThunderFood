import { createAuthenticatedApiClient } from '@thunderfood/api';
import { useAuthStore, type User } from '@/app/store/authStore';
import { useToastStore } from '@/shared/stores/toastStore';

export const LOCKED_ACCOUNT_NOTICE_KEY = 'thunderfood_locked_account_notice';

const client = createAuthenticatedApiClient<User>({
  baseUrlOptions: {
    viteApiUrl: import.meta.env.VITE_API_URL,
    viteApiBaseUrl: import.meta.env.VITE_API_BASE_URL,
    isProd: import.meta.env.PROD,
  },
  getAccessToken: () => useAuthStore.getState().accessToken,
  isAuthenticated: () => useAuthStore.getState().isAuthenticated,
  getRefreshPayload: () => ({ rememberMe: useAuthStore.getState().rememberSession }),
  onTokenRefreshed: (data) => {
    const store = useAuthStore.getState();
    store.login(data.user, data.token, store.rememberSession);
  },
  onLogout: () => useAuthStore.getState().logout(),
  lockedAccountNoticeKey: LOCKED_ACCOUNT_NOTICE_KEY,
  onLockedOnLoginPage: (message) => {
    useToastStore.getState().showToast(message, 'error');
  },
  onForbidden: (message, { isAuthRoute }) => {
    if (!isAuthRoute) {
      useToastStore.getState().showToast(message, 'error');
    }
  },
  onRateLimit: (rateLimitMsg) => {
    useToastStore.getState().showToast(rateLimitMsg, 'error');
  },
});

export const axiosClient = client.axiosClient;
export const ensureCsrfToken = client.ensureCsrfToken;
