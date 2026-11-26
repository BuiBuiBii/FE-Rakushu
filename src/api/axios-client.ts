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
  localStorage.removeItem("rakushu_user_role");
  localStorage.removeItem("rakushu_custom_avatar");
  localStorage.removeItem("rakushu_avatar_key");
  localStorage.removeItem("rakushu_user_profile");
};

export const API_BASE_URL: string = (
  process.env.NEXT_PUBLIC_API_BASE_URL || ""
).replace(/\/+$/, "");

/**
 * Điều hướng an toàn về trang đăng nhập khi phiên làm việc hết hạn
 */
let isRedirecting = false;
export const redirectToLogin = (): void => {
  if (typeof window === "undefined") return;

  // Xóa sạch toàn bộ token xác thực
  clearAuthTokens();

  if (isRedirecting) return;

  const pathname = window.location.pathname;
  const isPublicPage =
    pathname === "/" ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/register") ||
    pathname.startsWith("/forgot-password") ||
    pathname.startsWith("/verify-email") ||
    pathname.startsWith("/reset-password");

  if (!isPublicPage) {
    isRedirecting = true;
    const search = window.location.search;
    const returnUrl = encodeURIComponent(pathname + search);
    window.location.href = `/login?returnUrl=${returnUrl}`;
  }
};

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
 * Request Interceptor: Gắn Bearer Token nếu có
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
 * Hàng đợi xử lý cho các request đồng thời khi đang refresh token
 * (Ngăn chặn Race Condition & Thundering Herd khi nhiều API cùng nhận 401)
 */
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: any) => void;
}> = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else if (token) {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

/**
 * Trích xuất Access Token & Refresh Token từ phản hồi của máy chủ
 */
const extractTokens = (
  resData: any
): { accessToken?: string; refreshToken?: string } => {
  const data = resData?.data || resData;
  const accessToken =
    data?.accessToken ||
    data?.token ||
    data?.access_token ||
    resData?.accessToken ||
    resData?.token ||
    resData?.access_token;

  const refreshToken =
    data?.refreshToken ||
    data?.refresh_token ||
    resData?.refreshToken ||
    resData?.refresh_token;

  return { accessToken, refreshToken };
};

/**
 * Response Interceptor: Tự động refresh token và quay về login nếu thất bại
 */
axiosClient.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };

    if (!originalRequest) {
      return Promise.reject(error);
    }

    const url = originalRequest.url || "";
    const isAuthEndpoint =
      url.includes("/api/auth/login") ||
      url.includes("/api/auth/register") ||
      url.includes("/api/auth/verify");

    // Nếu endpoint đăng nhập/đăng ký trả 401/400 thì trả lỗi để hiển thị lên form
    if (isAuthEndpoint) {
      return Promise.reject(error);
    }

    // Nếu chính endpoint refresh-token bị lỗi -> chắc chắn phiên đã hết hạn hoàn toàn -> chuyển về login
    if (url.includes("/api/auth/refresh-token")) {
      processQueue(error, null);
      isRefreshing = false;
      redirectToLogin();
      return Promise.reject(error);
    }

    // Xử lý 401 Unauthorized
    if (error.response?.status === 401) {
      // 1. Nếu request này đã thử retry một lần mà vẫn 401 -> token không hợp lệ -> về login
      if (originalRequest._retry) {
        redirectToLogin();
        return Promise.reject(error);
      }

      const refreshToken = getRefreshToken();
      // 2. Nếu không có refreshToken trong storage -> không thể làm mới -> về login
      if (!refreshToken) {
        redirectToLogin();
        return Promise.reject(error);
      }

      // 3. Nếu đang có một request khác thực hiện refresh token -> đưa request này vào hàng đợi
      if (isRefreshing) {
        return new Promise<string>((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((newToken) => {
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${newToken}`;
            }
            return axiosClient(originalRequest);
          })
          .catch((err) => {
            return Promise.reject(err);
          });
      }

      // 4. Bắt đầu tiến trình làm mới token
      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const res = await axios.post(
          `${API_BASE_URL}/api/auth/refresh-token`,
          { refreshToken },
          {
            headers: { "Content-Type": "application/json" },
          }
        );

        const { accessToken: newAccessToken, refreshToken: newRefreshToken } =
          extractTokens(res.data);

        if (!newAccessToken) {
          throw new Error("Không nhận được Access Token mới từ máy chủ");
        }

        // Lưu token mới vào storage
        setAuthTokens(newAccessToken, newRefreshToken || refreshToken);

        // Giải phóng hàng đợi với token mới
        processQueue(null, newAccessToken);

        // Gửi lại request ban đầu với token mới
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        }
        return axiosClient(originalRequest);
      } catch (refreshErr) {
        // Nếu refresh token thất bại (hết hạn, bị thu hồi, ...) -> xóa token và chuyển về login
        processQueue(refreshErr, null);
        redirectToLogin();
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);
