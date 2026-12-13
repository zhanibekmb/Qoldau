"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, tokens } from "./api";
import type { Role, User } from "./types";

interface AuthCtx {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (data: RegisterData) => Promise<RegisterResult>;
  verifyEmail: (token: string, password: string, name?: { first_name: string; last_name: string }) => Promise<User>;
  updateProfile: (data: ProfileData) => Promise<User>;
  changePassword: (current: string, next: string) => Promise<User>;
  logout: () => Promise<void>;
}

export interface RegisterData { first_name: string; last_name: string; email: string; language: string }
/** dev_verify_token is only returned by the development/demo API profile, never in production. */
export interface RegisterResult { message: string; email: string; dev_verify_token?: string | null }

/** SDU student mailbox: 9-digit student ID @sdu.edu.kz (mirrors the backend RegisterIn check). */
export const SDU_STUDENT_EMAIL = /^\d{9}@sdu\.edu\.kz$/i;

/** A name part in Latin letters, as on the SDU student card (mirrors the backend NAME_PART). */
export const LATIN_NAME = /^[A-Za-z]+(?:[ '’-][A-Za-z]+)*$/;

/** Collapse spaces and fix letter case like the server does: "aIGERIM" -> "Aigerim", "o'neil" -> "O'Neil". */
export function formatNamePart(value: string): string {
  const v = value.trim().replace(/\s+/g, " ");
  return LATIN_NAME.test(v) ? v.replace(/[A-Za-z]+/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase()) : v;
}

export interface ProfileData { first_name?: string; last_name?: string; language?: string }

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

  const register = useCallback((data: RegisterData) =>
    api<RegisterResult>("/auth/register", { method: "POST", json: data }), []);

  const verifyEmail = useCallback(async (token: string, password: string,
    name?: { first_name: string; last_name: string }) => startSession(
    await api<TokenPair>("/auth/verify-email", {
      method: "POST", json: { token, new_password: password, confirm_password: password, ...name },
    })
  ), [startSession]);

  const updateProfile = useCallback(async (data: ProfileData) => {
    const me = await api<User>("/auth/me", { method: "PATCH", json: data });
    setUser(me);
    return me;
  }, []);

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

  return <Ctx.Provider value={{ user, loading, login, register, verifyEmail, updateProfile, changePassword, logout }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth outside provider");
  return ctx;
}

export const isStaff = (u: User | null) => !!u && u.role !== "student";
