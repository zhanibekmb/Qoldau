"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, tokens } from "./api";
import type { Role, User } from "./types";

interface AuthCtx {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (data: RegisterData) => Promise<User>;
  changePassword: (current: string, next: string) => Promise<User>;
  logout: () => Promise<void>;
}

export interface RegisterData { name: string; email: string; password: string; language: string }

/** SDU student mailbox: 9-digit student ID @sdu.edu.kz (mirrors the backend RegisterIn check). */
export const SDU_STUDENT_EMAIL = /^\d{9}@sdu\.edu\.kz$/i;

interface TokenPair { access_token: string; refresh_token: string }

const Ctx = createContext<AuthCtx | null>(null);

export function homeFor(role: Role): string {
  if (role === "student") return "/dashboard";
  if (role === "admin") return "/analytics";
  return "/agent/board";
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tokens.access) {
      setLoading(false);
      return;
    }
    api<User>("/auth/me")
      .then(setUser)
      .catch(() => tokens.clear())
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const onLogout = () => setUser(null);
    window.addEventListener("qoldau:logout", onLogout);
    return () => window.removeEventListener("qoldau:logout", onLogout);
  }, []);

  const startSession = useCallback(async (pair: TokenPair) => {
    tokens.set(pair.access_token, pair.refresh_token);
    const me = await api<User>("/auth/me");
    setUser(me);
    return me;
  }, []);

  const login = useCallback(async (email: string, password: string) => startSession(
    await api<TokenPair>("/auth/login", { method: "POST", json: { email, password } })
  ), [startSession]);

  const register = useCallback(async (data: RegisterData) => startSession(
    await api<TokenPair>("/auth/register", { method: "POST", json: data })
  ), [startSession]);

  const changePassword = useCallback(async (current: string, next: string) => startSession(
    await api<TokenPair>("/auth/change-password", {
      method: "POST", json: { current_password: current, new_password: next },
    })
  ), [startSession]);

  const logout = useCallback(async () => {
    try {
      await api("/auth/logout", { method: "POST" });
    } catch {}
    tokens.clear();
    setUser(null);
  }, []);

  return <Ctx.Provider value={{ user, loading, login, register, changePassword, logout }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth outside provider");
  return ctx;
}

export const isStaff = (u: User | null) => !!u && u.role !== "student";
