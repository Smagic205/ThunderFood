import { axiosClient, ensureCsrfToken } from './axiosClient';

export interface User {
  id: number;
  email: string;
  fullName: string;
  role: 'CUSTOMER' | 'ADMIN' | 'STAFF' | 'SHIPPER';
  avatarUrl: string | null;
  phone?: string;
  authProvider?: 'LOCAL' | 'GOOGLE';
  status?: 'ACTIVE' | 'LOCKED';
}

export interface AuthResponse {
  token: string;
  refreshToken?: string | null;
  user: User;
  message?: string;
  requiresVerification?: boolean;
}

export interface ApiResponse<T> {
  status: string;
  message: string;
  data: T;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  phone?: string;
  password: string;
}

export interface ResetPasswordPayload {
  email: string;
  otp: string;
  newPassword: string;
}

export const authApi = {
  ensureCsrf: ensureCsrfToken,

  login: async (data: { email: string; password: string; rememberMe?: boolean }): Promise<AuthResponse> => {
    const response = await axiosClient.post<ApiResponse<AuthResponse>>('/v1/auth/login', data);
    return response.data.data;
  },

  register: async (data: RegisterPayload): Promise<AuthResponse> => {
    const response = await axiosClient.post<ApiResponse<AuthResponse>>('/v1/auth/register', data);
    return response.data.data;
  },

  googleLogin: async (idToken: string): Promise<AuthResponse> => {
    const response = await axiosClient.post<ApiResponse<AuthResponse>>('/v1/auth/google', { idToken });
    return response.data.data;
  },

  verifyEmail: async (token: string): Promise<AuthResponse> => {
    const response = await axiosClient.post<ApiResponse<AuthResponse>>(`/v1/auth/verify-email?token=${encodeURIComponent(token)}`);
    return response.data.data;
  },

  resendActivation: async (email: string): Promise<string> => {
    const response = await axiosClient.post<ApiResponse<string>>('/v1/auth/resend-activation', { email });
    return response.data.message;
  },

  forgotPassword: async (email: string): Promise<string> => {
    const response = await axiosClient.post<ApiResponse<string>>('/v1/auth/forgot-password', { email });
    return response.data.message;
  },

  resetPassword: async (data: ResetPasswordPayload): Promise<string> => {
    const response = await axiosClient.post<ApiResponse<string>>('/v1/auth/reset-password', data);
    return response.data.message;
  },

  refreshToken: async (rememberMe = true): Promise<AuthResponse> => {
    const response = await axiosClient.post<ApiResponse<AuthResponse>>('/v1/auth/refresh-token', { rememberMe });
    return response.data.data;
  },

  logout: async (): Promise<void> => {
    await axiosClient.post<ApiResponse<null>>('/v1/auth/logout', {}, { timeout: 5000 });
  },
};
