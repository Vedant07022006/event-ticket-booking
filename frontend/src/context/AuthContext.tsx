import { ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import {
  LoginPayload,
  RegisterPayload,
  loginUser,
  registerUser,
} from "../api/auth.api";
import { configureApiAuth } from "../api/client";
import { AuthResponse, User } from "../types/api";
import { AuthContext, AuthContextValue } from "./auth-context";

const STORAGE_KEY = "stub_seat_auth";

interface StoredSession {
  token: string;
  user: User;
}

function loadSession(): StoredSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSession>;
    if (
      typeof parsed?.token === "string" &&
      parsed.user &&
      typeof parsed.user.id === "string" &&
      typeof parsed.user.role === "string"
    ) {
      return { token: parsed.token, user: parsed.user };
    }
    return null;
  } catch {
    return null;
  }
}

function saveSession(session: StoredSession | null): void {
  if (!session) {
    localStorage.removeItem(STORAGE_KEY);
    return;
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<StoredSession | null>(loadSession);

  const applyAuth = useCallback((result: AuthResponse): User => {
    const next = { token: result.token, user: result.user };
    saveSession(next);
    setSession(next);
    return result.user;
  }, []);

  const logout = useCallback(() => {
    saveSession(null);
    setSession(null);
  }, []);

  useEffect(() => {
    configureApiAuth(() => session?.token ?? null, logout);
  }, [session?.token, logout]);

  const login = useCallback(
    async (payload: LoginPayload): Promise<User> => {
      const result = await loginUser(payload);
      return applyAuth(result);
    },
    [applyAuth],
  );

  const register = useCallback(
    async (payload: RegisterPayload): Promise<User> => {
      const result = await registerUser(payload);
      return applyAuth(result);
    },
    [applyAuth],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      token: session?.token ?? null,
      isAuthenticated: Boolean(session?.token),
      isAdmin: session?.user.role === "admin",
      login,
      register,
      logout,
    }),
    [session, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
