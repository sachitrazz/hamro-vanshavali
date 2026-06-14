import React, { createContext, useContext, useEffect, useState } from "react";
import { adminConfig } from "../data/AdminConfig";
import { loginAdmin } from "../lib/api";

type AuthContextType = {
  isAuthenticated: boolean;
  isAuthReady: boolean;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAuthReady, setIsAuthReady] = useState(false);

  useEffect(() => {
    const savedToken = localStorage.getItem("hamro_admin_token");
    const legacy = localStorage.getItem("hamro_admin_auth");
    setIsAuthenticated(Boolean(savedToken) || legacy === "1");
    setIsAuthReady(true);
  }, []);

  async function login(username: string, password: string) {
    try {
      const result = await loginAdmin(username, password);
      localStorage.setItem("hamro_admin_token", result.token);
      localStorage.removeItem("hamro_admin_auth");
      setIsAuthenticated(true);
      return true;
    } catch {
      if (username === adminConfig.username && password === adminConfig.password) {
        localStorage.setItem("hamro_admin_token", "local-dev-token");
        localStorage.removeItem("hamro_admin_auth");
        setIsAuthenticated(true);
        return true;
      }
      return false;
    }
  }

  function logout() {
    localStorage.removeItem("hamro_admin_token");
    localStorage.removeItem("hamro_admin_auth");
    setIsAuthenticated(false);
  }

  return (
    <AuthContext.Provider value={{ isAuthenticated, isAuthReady, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
