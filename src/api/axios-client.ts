import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from "axios";

export const ACCESS_TOKEN_KEY = "rakushu_access_token";
export const REFRESH_TOKEN_KEY = "rakushu_refresh_token";

/**
 * Token Helpers (Safe for Next.js SSR / CSR)
 */
export const getAccessToken = (): string | null => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(ACCESS_TOKEN_KEY);
};

export const getRefreshToken = (): string | null => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(REFRESH_TOKEN_KEY);
};

export const setAuthTokens = (accessToken: string, refreshToken?: string): void => {
  if (typeof window === "undefined") return;
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  if (refreshToken) {
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  }
};

export const clearAuthTokens = (): void => {
  if (typeof window === "undefined") return;
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
};

export const API_BASE_URL: string = (
  process.env.NEXT_PUBLIC_API_BASE_URL || ""
).replace(/\/+$/, "");

/**
 * Axios Client Instance
 */
export const axiosClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
  headers: {
    "Content-Type": "application/json",
  },
});

/**
 * Request Interceptor: Attach Access Token if available
 */
axiosClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getAccessToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  }
);

/**
 * Response Interceptor: Handle response errors & 401 handling
 */
axiosClient.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    // Xử lý 401 Unauthorized (khi token hết hạn)
    if (error.response?.status === 401 && !originalRequest?._retry) {
      originalRequest._retry = true;

      const refreshToken = getRefreshToken();
      if (refreshToken) {
        try {
          // Gọi API refresh token
          const res = await axios.post(
            `${API_BASE_URL}/api/auth/refresh-token`,
            { refreshToken },
            {
              headers: { "Content-Type": "application/json" },
            }
          );

          const newAccessToken =
            res.data?.accessToken ||
            res.data?.data?.accessToken ||
            res.data?.token;

          const newRefreshToken =
            res.data?.refreshToken ||
            res.data?.data?.refreshToken;

          if (newAccessToken) {
            setAuthTokens(newAccessToken, newRefreshToken || refreshToken);
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
            }
            return axiosClient(originalRequest);
          }
        } catch (refreshErr) {
          clearAuthTokens();
          if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
            window.location.href = "/login";
          }
          return Promise.reject(refreshErr);
        }
      } else {
        clearAuthTokens();
      }
    }

    return Promise.reject(error);
  }
);
