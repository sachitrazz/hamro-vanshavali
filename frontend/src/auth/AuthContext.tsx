import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

export type Role = "User" | "Admin" | "Super Admin";
export type AccountStatus = "Approved" | "Pending Approval" | "Disabled";
export type AuthUser = { id: string; fullName: string; email: string; phone: string; password: string; role: Role; panghait: string; status: AccountStatus };

const USERS_KEY = "hamro-vansavali-users";
const SESSION_KEY = "hamro-vansavali-session";
export const defaultSuperAdmin: AuthUser = { id: "SA001", fullName: "System Administrator", email: "admin@gmail.com", phone: "9812345678", password: "Admin@123", role: "Super Admin", panghait: "System", status: "Approved" };

const readUsers = () => {
  try { const saved = JSON.parse(localStorage.getItem(USERS_KEY) || "[]") as AuthUser[]; return saved.some(u=>u.email===defaultSuperAdmin.email) ? saved : [defaultSuperAdmin, ...saved]; }
  catch { return [defaultSuperAdmin]; }
};
const readSession = () => {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY) || "null") as AuthUser | null; } catch { return null; }
};
const homeFor = (role: Role) => role === "Super Admin" ? "/super-admin" : role === "Admin" ? "/admin" : "/dashboard";

type AuthValue = {
  user: AuthUser | null; users: AuthUser[];
  login: (identity:string,password:string) => { ok:boolean; message?:string; user?:AuthUser };
  logout: () => void; register: (account: Omit<AuthUser,"id"|"status">) => AuthUser;
  updateUser: (id:string, updates:Partial<AuthUser>) => void;
};
const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({children}:{children:ReactNode}) {
  const [users,setUsers] = useState<AuthUser[]>(readUsers);
  const [user,setUser] = useState<AuthUser|null>(readSession);
  const persistUsers = (next:AuthUser[]) => { setUsers(next); localStorage.setItem(USERS_KEY,JSON.stringify(next)); };
  const login = (identity:string,password:string) => {
    const found = users.find(u => (u.email.toLowerCase()===identity.toLowerCase().trim() || u.phone===identity.trim()) && u.password===password);
    if (!found) return {ok:false,message:"Invalid email/phone or password."};
    if (found.status === "Pending Approval") return {ok:false,message:"Your account is awaiting approval."};
    if (found.status === "Disabled") return {ok:false,message:"This account has been disabled."};
    setUser(found); localStorage.setItem(SESSION_KEY,JSON.stringify(found)); return {ok:true,user:found};
  };
  const logout = () => { setUser(null); localStorage.removeItem(SESSION_KEY); };
  const register = (account:Omit<AuthUser,"id"|"status">) => { const created:AuthUser={...account,id:`U${Date.now()}`,status:"Pending Approval"}; persistUsers([...users,created]); return created; };
  const updateUser = (id:string,updates:Partial<AuthUser>) => { const next=users.map(u=>u.id===id?{...u,...updates}:u); persistUsers(next); if(user?.id===id){const current=next.find(u=>u.id===id)||null;setUser(current);if(current)localStorage.setItem(SESSION_KEY,JSON.stringify(current));} };
  const value=useMemo(()=>({user,users,login,logout,register,updateUser}),[user,users]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth(){const value=useContext(AuthContext);if(!value)throw new Error("useAuth must be used inside AuthProvider");return value;}
export { homeFor };
