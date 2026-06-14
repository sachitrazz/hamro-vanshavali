import React, { createContext, useContext, useEffect, useState } from "react";
import { adminConfig } from "../data/AdminConfig";
import { loginAdmin, type AuthUser } from "../lib/api";

type AuthContextType = {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isAuthReady: boolean;
  isAdmin: boolean;
  role: AuthUser["role"] | null;
  login: (username: string, password: string) => Promise<boolean>;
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

  async function login(username: string, password: string) {
    try {
      const result = await loginAdmin(username, password);
      persist(result.token, result.user);
      return true;
    } catch {
      // Offline fallback: allow the built-in local admin to sign in.
      if (username === adminConfig.username && password === adminConfig.password) {
        persist("local-dev-token", {
          id: 0,
          username,
          email: "",
          role: "admin",
        });
        return true;
      }
      return false;
    }
  }

  function logout() {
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
