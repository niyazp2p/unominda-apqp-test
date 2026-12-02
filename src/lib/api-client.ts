import axios, {
  AxiosError,
  AxiosInstance,
  InternalAxiosRequestConfig,
} from "axios";
import type { TokenResponse } from "@/types/auth";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://unominda-apqp-api.onrender.com/api/v1";

export const TOKEN_STORAGE_KEYS = {
  ACCESS: "um_apqp_access_token",
  REFRESH: "um_apqp_refresh_token",
} as const;

export interface ParsedApiError {
  status: number;
  message: string;
  retryAfterSeconds?: number;
}

export function parseApiError(error: unknown): ParsedApiError {
  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<{ detail?: unknown; message?: string }>;
    const status = axiosErr.response?.status ?? 0;
    const retryHeader = axiosErr.response?.headers?.["retry-after"];
    const retryAfterSeconds = retryHeader ? Number(retryHeader) : undefined;

    const detail = axiosErr.response?.data?.detail;
    let message =
      axiosErr.response?.data?.message ||
      axiosErr.message ||
      "Unexpected network error.";

    if (typeof detail === "string") {
      message = detail;
    } else if (Array.isArray(detail) && detail.length > 0) {
      // Pydantic v2 422 validation error array
      message = detail
        .map((item: { loc?: string[]; msg?: string }) => {
          const field = item.loc?.[item.loc.length - 1];
          return field ? `${field}: ${item.msg}` : item.msg;
        })
        .filter(Boolean)
        .join(" | ");
    } else if (detail && typeof detail === "object" && "message" in detail) {
      message = String((detail as { message: unknown }).message);
    }

    return {
      status,
      message,
      retryAfterSeconds: Number.isFinite(retryAfterSeconds)
        ? retryAfterSeconds
        : undefined,
    };
  }

  if (error instanceof Error) {
    return { status: 0, message: error.message };
  }

  return { status: 0, message: "An unexpected error occurred." };
}

export function getStoredAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_STORAGE_KEYS.ACCESS);
}

export function getStoredRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_STORAGE_KEYS.REFRESH);
}

export function setStoredTokens(accessToken: string, refreshToken: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(TOKEN_STORAGE_KEYS.ACCESS, accessToken);
  localStorage.setItem(TOKEN_STORAGE_KEYS.REFRESH, refreshToken);
}

export function clearStoredTokens(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_STORAGE_KEYS.ACCESS);
  localStorage.removeItem(TOKEN_STORAGE_KEYS.REFRESH);
}

// Callback registered by Zustand store so silent token updates or forced logouts sync UI state
type TokenSyncListener = {
  onTokensRefreshed: (tokens: TokenResponse) => void;
  onSessionExpired: () => void;
};

let syncListener: TokenSyncListener | null = null;

export function registerAuthSyncListener(listener: TokenSyncListener | null): void {
  syncListener = listener;
}

// Single-flight mutex preventing parallel 401s from replaying a rotated JTI
let refreshPromise: Promise<TokenResponse> | null = null;

async function executeSingleFlightRefresh(): Promise<TokenResponse> {
  if (refreshPromise) {
    return refreshPromise;
  }

  const refreshToken = getStoredRefreshToken();
  if (!refreshToken) {
    throw new Error("No refresh token available.");
  }

  refreshPromise = axios
    .post<TokenResponse>(
      `${API_BASE_URL}/auth/refresh`,
      { refresh_token: refreshToken },
      { headers: { "Content-Type": "application/json" } }
    )
    .then((response) => {
      const data = response.data;
      setStoredTokens(data.access_token, data.refresh_token);
      syncListener?.onTokensRefreshed(data);
      return data;
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
}

interface RetriableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

export const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach Bearer Access JWT on every outbound request
apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getStoredAccessToken();
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Intercept 401 Unauthorized responses & execute single-flight refresh rotation
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetriableRequestConfig | undefined;
    const status = error.response?.status;
    const requestUrl = originalRequest?.url || "";

    // Never attempt refresh on login, refresh, or forgot-password endpoints
    const isAuthEndpoint =
      requestUrl.includes("/auth/login") ||
      requestUrl.includes("/auth/refresh") ||
      requestUrl.includes("/auth/forgot-password");

    if (status === 401 && originalRequest && !originalRequest._retry && !isAuthEndpoint) {
      originalRequest._retry = true;

      try {
        const rotated = await executeSingleFlightRefresh();
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${rotated.access_token}`;
        }
        return apiClient(originalRequest);
      } catch {
        clearStoredTokens();
        syncListener?.onSessionExpired();
        return Promise.reject(error);
      }
    }

    return Promise.reject(error);
  }
);