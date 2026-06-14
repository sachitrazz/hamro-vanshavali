import { Navigate } from "react-router-dom";
import type { ReactElement } from "react";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ children }: { children: ReactElement }) {
  const { isAuthenticated, isAuthReady } = useAuth();
  if (!isAuthReady) return null;
  if (!isAuthenticated) return <Navigate to="/admin/login" replace />;
  return children;
}
