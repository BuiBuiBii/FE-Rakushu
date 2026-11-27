export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
}

export interface SendVerificationCodeRequest {
  email: string;
}

export interface VerifyRequest {
  email: string;
  code: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface SendPasswordResetCodeRequest {
  email: string;
}

export interface ResetPasswordRequest {
  code: string;
  email: string;
  newPassword: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken?: string;
  expiresIn?: number;
  tokenType?: string;
}

export interface AuthUser {
  id?: string;
  email: string;
  fullName?: string;
  avatarUrl?: string;
  role?: string;
  [key: string]: unknown;
}

export interface AuthResponse<T = unknown> {
  success?: boolean;
  message?: string;
  data?: T;
  accessToken?: string;
  refreshToken?: string;
  user?: AuthUser;
  [key: string]: unknown;
}
