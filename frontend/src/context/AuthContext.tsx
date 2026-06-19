import React, { createContext, useContext, useEffect, useState } from "react";
import { loginAdmin, logoutAdmin, type AuthUser } from "../lib/api";

export type LoginResult = { ok: true } | { ok: false; reason: "invalid" | "unreachable"; message: string };

type AuthContextType = {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isAuthReady: boolean;
  isAdmin: boolean;
  role: AuthUser["role"] | null;
  login: (username: string, password: string) => Promise<LoginResult>;
  logout: () => void;
};

const TOKEN_KEY = "hamro_admin_token";
const USER_KEY = "hamro_admin_user";

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);

  useEffect(() => {
    const savedToken = localStorage.getItem(TOKEN_KEY);
    const savedUser = localStorage.getItem(USER_KEY);
    if (savedToken && savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
      }
    }
    setIsAuthReady(true);
  }, []);

  function persist(token: string, nextUser: AuthUser) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    localStorage.removeItem("hamro_admin_auth"); // clear legacy flag
    setUser(nextUser);
  }

  async function login(username: string, password: string): Promise<LoginResult> {
    try {
      const result = await loginAdmin(username, password);
      persist(result.token, result.user);
      return { ok: true };
    } catch (error) {
      // A failed fetch (TypeError) means the backend is unreachable. Surface that
      // honestly instead of silently storing a fake token that fails every real
      // authenticated request afterwards. Any other error is a rejected login.
      if (error instanceof TypeError) {
        return {
          ok: false,
          reason: "unreachable",
          message: "Backend unavailable. Start the server and try again.",
        };
      }
      return {
        ok: false,
        reason: "invalid",
        message: error instanceof Error && error.message ? error.message : "Invalid admin credentials.",
      };
    }
  }

  function logout() {
    // Record the logout while the token is still present (best-effort), then
    // clear local auth regardless of whether the request succeeds.
    void logoutAdmin().catch(() => undefined);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem("hamro_admin_auth");
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isAuthReady,
        isAdmin: user?.role === "admin",
        role: user?.role ?? null,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
