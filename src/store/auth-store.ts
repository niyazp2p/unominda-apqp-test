"use client";

import { create } from "zustand";
import {
  apiClient,
  clearStoredTokens,
  getStoredAccessToken,
  registerAuthSyncListener,
  setStoredTokens,
} from "@/lib/api-client";
import { getClientDeviceName } from "@/lib/device";
import { hasAnyPermission, hasPermission } from "@/lib/rbac";
import type {
  AuthMessageResponse,
  AuthUserSummary,
  LoginRequest,
  PermissionCode,
  TokenResponse,
} from "@/types/auth";
import type { UserProfileResponse } from "@/types/user";

interface AuthState {
  user: AuthUserSummary | null;
  profile: UserProfileResponse | null;
  mustChangePassword: boolean;
  isAuthenticated: boolean;
  isHydrating: boolean;
  isInitialized: boolean;

  // Actions
  initializeAuth: () => Promise<void>;
  login: (identifier: string, password: string) => Promise<TokenResponse>;
  refreshProfile: () => Promise<UserProfileResponse | null>;
  markPasswordChanged: () => void;
  logout: () => Promise<void>;
  logoutAll: () => Promise<AuthMessageResponse | null>;
  clearAuthState: () => void;

  // RBAC Helpers
  can: (permission: PermissionCode) => boolean;
  canAny: (permissions: readonly PermissionCode[]) => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => {
  // Keep store synchronized if Axios silently rotates tokens or detects session revocation
  registerAuthSyncListener({
    onTokensRefreshed: (tokens: TokenResponse) => {
      set({
        user: tokens.user,
        mustChangePassword: tokens.must_change_password,
        isAuthenticated: true,
      });
    },
    onSessionExpired: () => {
      set({
        user: null,
        profile: null,
        mustChangePassword: false,
        isAuthenticated: false,
        isHydrating: false,
        isInitialized: true,
      });
    },
  });

  return {
    user: null,
    profile: null,
    mustChangePassword: false,
    isAuthenticated: false,
    isHydrating: false,
    isInitialized: false,

    initializeAuth: async () => {
      if (get().isHydrating) return;

      const accessToken = getStoredAccessToken();
      if (!accessToken) {
        set({
          user: null,
          profile: null,
          mustChangePassword: false,
          isAuthenticated: false,
          isHydrating: false,
          isInitialized: true,
        });
        return;
      }

      set({ isHydrating: true });
      try {
        const { data } = await apiClient.get<UserProfileResponse>("/users/me");
        set({
          profile: data,
          user: {
            id: data.id,
            employee_id: data.employee_id,
            email: data.email,
            full_name: data.full_name,
            role: data.role,
            plant_location: data.plant_location,
            permissions: data.permissions,
          },
          mustChangePassword: data.must_change_password,
          isAuthenticated: true,
          isHydrating: false,
          isInitialized: true,
        });
      } catch {
        clearStoredTokens();
        set({
          user: null,
          profile: null,
          mustChangePassword: false,
          isAuthenticated: false,
          isHydrating: false,
          isInitialized: true,
        });
      }
    },

    login: async (identifier: string, password: string) => {
      const payload: LoginRequest = {
        identifier: identifier.trim(),
        password,
        device_name: getClientDeviceName(),
      };

      const { data } = await apiClient.post<TokenResponse>("/auth/login", payload);
      setStoredTokens(data.access_token, data.refresh_token);

      set({
        user: data.user,
        mustChangePassword: data.must_change_password,
        isAuthenticated: true,
        isInitialized: true,
      });

      // Hydrate full profile (upline manager, CFT teams, timezone) in background
      void get().refreshProfile();
      return data;
    },

    refreshProfile: async () => {
      try {
        const { data } = await apiClient.get<UserProfileResponse>("/users/me");
        set({
          profile: data,
          user: {
            id: data.id,
            employee_id: data.employee_id,
            email: data.email,
            full_name: data.full_name,
            role: data.role,
            plant_location: data.plant_location,
            permissions: data.permissions,
          },
          mustChangePassword: data.must_change_password,
          isAuthenticated: true,
        });
        return data;
      } catch {
        return null;
      }
    },

    markPasswordChanged: () => {
      const currentProfile = get().profile;
      set({
        mustChangePassword: false,
        profile: currentProfile
          ? { ...currentProfile, must_change_password: false }
          : null,
      });
    },

    logout: async () => {
      try {
        await apiClient.post("/auth/logout");
      } catch {
        // Ignore network/401 errors during teardown; always clear local tokens
      } finally {
        clearStoredTokens();
        set({
          user: null,
          profile: null,
          mustChangePassword: false,
          isAuthenticated: false,
          isInitialized: true,
        });
      }
    },

    logoutAll: async () => {
      try {
        const { data } = await apiClient.post<AuthMessageResponse>("/auth/logout-all");
        return data;
      } finally {
        clearStoredTokens();
        set({
          user: null,
          profile: null,
          mustChangePassword: false,
          isAuthenticated: false,
          isInitialized: true,
        });
      }
    },

    clearAuthState: () => {
      clearStoredTokens();
      set({
        user: null,
        profile: null,
        mustChangePassword: false,
        isAuthenticated: false,
        isInitialized: true,
      });
    },

    can: (permission: PermissionCode) => {
      const { user } = get();
      return hasPermission(user?.permissions, user?.role, permission);
    },

    canAny: (permissions: readonly PermissionCode[]) => {
      const { user } = get();
      return hasAnyPermission(user?.permissions, user?.role, permissions);
    },
  };
});