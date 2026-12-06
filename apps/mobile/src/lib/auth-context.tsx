import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import * as SecureStore from "expo-secure-store";
import type { UserSummary } from "@gramoss/shared";
import { apiRequest, TOKEN_KEY } from "./api";

interface MobileAuthValue {
  user: UserSummary | null;
  loading: boolean;
  refreshUser: () => Promise<void>;
  saveToken: (token: string) => Promise<void>;
  logout: () => Promise<void>;
}

const MobileAuthContext = createContext<MobileAuthValue | null>(null);

export function MobileAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const data = await apiRequest<{ user: UserSummary | null }>("/api/auth/me");
      setUser(data.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const saveToken = useCallback(
    async (token: string) => {
      await SecureStore.setItemAsync(TOKEN_KEY, token);
      await refreshUser();
    },
    [refreshUser]
  );

  const logout = useCallback(async () => {
    await apiRequest("/api/auth/logout", { method: "POST" }).catch(() => {});
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    setUser(null);
  }, []);

  return (
    <MobileAuthContext.Provider
      value={{ user, loading, refreshUser, saveToken, logout }}
    >
      {children}
    </MobileAuthContext.Provider>
  );
}

export function useMobileAuth() {
  const ctx = useContext(MobileAuthContext);
  if (!ctx) throw new Error("useMobileAuth must be used inside MobileAuthProvider");
  return ctx;
}
