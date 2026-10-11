export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
}

export interface SendVerificationCodeRequest {
  email: string;
  [key: string]: unknown;
}

export interface VerifyRequest {
  email: string;
  code: string;
  [key: string]: unknown;
}

export interface LoginRequest {
  email: string;
  password?: string;
  [key: string]: unknown;
}

export interface RefreshTokenRequest {
  refreshToken: string;
  [key: string]: unknown;
}

export interface ChangePasswordRequest {
  currentPassword?: string;
  newPassword?: string;
  [key: string]: unknown;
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
