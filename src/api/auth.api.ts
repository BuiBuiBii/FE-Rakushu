import { axiosClient, clearAuthTokens, setAuthTokens } from "./axios-client";
import {
  RegisterRequest,
  SendVerificationCodeRequest,
  VerifyRequest,
  LoginRequest,
  RefreshTokenRequest,
  ChangePasswordRequest,
  SendPasswordResetCodeRequest,
  ResetPasswordRequest,
  AuthResponse,
} from "@/types/auth";

export const authApi = {
  /**
   * 1. POST /api/auth/register
   * Đăng ký tài khoản người dùng mới
   */
  register: async <T = AuthResponse>(data: RegisterRequest): Promise<T> => {
    const response = await axiosClient.post<T>("/api/auth/register", data);
    return response.data;
  },

  /**
   * 2. POST /api/auth/email-verification-code
   * Gửi mã xác thực về địa chỉ email của người dùng
   */
  sendEmailVerificationCode: async <T = AuthResponse>(
    data: SendVerificationCodeRequest
  ): Promise<T> => {
    const response = await axiosClient.post<T>(
      "/api/auth/email-verification-code",
      data
    );
    return response.data;
  },

  /**
   * 3. POST /api/auth/verify
   * Xác thực mã OTP / mã kích hoạt email
   */
  verify: async <T = AuthResponse>(data: VerifyRequest): Promise<T> => {
    const response = await axiosClient.post<T>("/api/auth/verify", data);
    return response.data;
  },

  /**
   * 4. POST /api/auth/login
   * Đăng nhập người dùng và nhận JWT token
   */
  login: async <T = AuthResponse>(data: LoginRequest): Promise<T> => {
    const response = await axiosClient.post<T>("/api/auth/login", data);
    const result = response.data as AuthResponse;

    const token =
      result.accessToken ||
      (result.data as { accessToken?: string })?.accessToken ||
      (result as { token?: string }).token ||
      (result.data as { token?: string })?.token ||
      (result as { access_token?: string })?.access_token ||
      (result.data as { access_token?: string })?.access_token;

    const refreshToken =
      result.refreshToken ||
      (result.data as { refreshToken?: string })?.refreshToken ||
      (result as { refresh_token?: string })?.refresh_token ||
      (result.data as { refresh_token?: string })?.refresh_token;

    if (token) {
      setAuthTokens(token, refreshToken);
    }

    return response.data;
  },

  /**
   * 5. POST /api/auth/refresh-token
   * Làm mới Access Token khi hết hạn
   */
  refreshToken: async <T = AuthResponse>(
    data: RefreshTokenRequest
  ): Promise<T> => {
    const response = await axiosClient.post<T>("/api/auth/refresh-token", data);
    const result = response.data as AuthResponse;

    const token =
      result.accessToken ||
      (result.data as { accessToken?: string })?.accessToken ||
      (result as { token?: string }).token ||
      (result.data as { token?: string })?.token ||
      (result as { access_token?: string })?.access_token ||
      (result.data as { access_token?: string })?.access_token;

    const newRefreshToken =
      result.refreshToken ||
      (result.data as { refreshToken?: string })?.refreshToken ||
      (result as { refresh_token?: string })?.refresh_token ||
      (result.data as { refresh_token?: string })?.refresh_token ||
      data.refreshToken;

    if (token) {
      setAuthTokens(token, newRefreshToken);
    }

    return response.data;
  },

  /**
   * 6. POST /api/auth/logout
   * Đăng xuất tài khoản và xóa token phiên làm việc
   */
  logout: async <T = AuthResponse>(): Promise<T> => {
    try {
      const response = await axiosClient.post<T>("/api/auth/logout");
      return response.data;
    } finally {
      clearAuthTokens();
    }
  },

  /**
   * 7. POST /api/auth/change-password
   * Thay đổi mật khẩu người dùng (yêu cầu đã đăng nhập)
   */
  changePassword: async <T = AuthResponse>(
    data: ChangePasswordRequest
  ): Promise<T> => {
    const response = await axiosClient.post<T>(
      "/api/auth/change-password",
      data
    );
    return response.data;
  },

  /**
   * 8. POST /api/auth/password-reset-code
   * Gửi mã xác thực 6 chữ số (hiệu lực 15 phút) về email để đặt lại mật khẩu
   */
  sendPasswordResetCode: async <T = AuthResponse>(
    data: SendPasswordResetCodeRequest
  ): Promise<T> => {
    const response = await axiosClient.post<T>(
      "/api/auth/password-reset-code",
      data
    );
    return response.data;
  },

  /**
   * 9. POST /api/auth/reset-password?code=...
   * Đặt lại mật khẩu mới bằng mã xác thực 6 chữ số (query string) gửi qua email
   */
  resetPassword: async <T = AuthResponse>(
    data: ResetPasswordRequest
  ): Promise<T> => {
    const { code, email, newPassword } = data;
    const response = await axiosClient.post<T>(
      "/api/auth/reset-password",
      { email, newPassword },
      { params: { code } }
    );
    return response.data;
  },
};
