import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { homeFor, useAuth, type Role } from "./AuthContext";

export function ProtectedRoute({children,roles}:{children:ReactNode;roles?:Role[]}) {
  const {user}=useAuth(); const location=useLocation();
  if(!user) return <Navigate to="/login" replace state={{from:location.pathname}}/>;
  if(user.status!=="Approved") return <Navigate to="/account-status" replace/>;
  if(roles && !roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace/>;
  return children;
}
export function GuestRoute({children}:{children:ReactNode}) { const {user}=useAuth(); return user ? <Navigate to={homeFor(user.role)} replace/> : children; }
