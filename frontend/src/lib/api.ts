import type { Person } from "../types/person";
import type { Family } from "../types/family";
import type { NewsData } from "../types/news";

// Configurable via VITE_API_BASE_URL at build time; falls back to local dev.
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:5000";

export type AuthUser = {
  id: number;
  username: string;
  email: string;
  role: "admin" | "editor";
  createdAt?: string;
  displayName?: string;
  photoUrl?: string;
  bio?: string;
  phone?: string;
  /** A protected account: only its owner can change its password, role, or delete it. */
  isMaster?: boolean;
};

const TOKEN_KEY = "hamro_admin_token";

function authHeaders(): Record<string, string> {
  if (typeof localStorage === "undefined") return {};
  const token = localStorage.getItem(TOKEN_KEY);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/**
 * Which family archive this page is for, derived from the subdomain
 * (e.g. khaakhamaanmajhiyaan.banshavali.com -> "khaakhamaanmajhiyaan").
 * On localhost/apex there's no subdomain; the backend falls back to its
 * DEFAULT_TENANT, and VITE_TENANT can override for local dev.
 */
function currentTenant(): string | undefined {
  const override = import.meta.env.VITE_TENANT as string | undefined;
  if (override) return override;
  if (typeof window === "undefined") return undefined;
  const host = window.location.hostname.toLowerCase();
  if (host === "localhost" || /^\d+\.\d+\.\d+\.\d+$/.test(host)) return undefined;
  const parts = host.split(".");
  if (parts.length >= 3 && parts[0] !== "www") return parts[0];
  return undefined;
}

function tenantHeaders(): Record<string, string> {
  const tenant = currentTenant();
  return tenant ? { "X-Tenant": tenant } : {};
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(),
      ...tenantHeaders(),
      ...options?.headers,
    },
    ...options,
  });

  if (!response.ok) {
    // A 401 while we were holding a token means the session expired or was
    // invalidated server-side. Clear it and bounce to the login screen.
    if (
      response.status === 401 &&
      typeof localStorage !== "undefined" &&
      localStorage.getItem(TOKEN_KEY)
    ) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem("hamro_admin_user");
      if (typeof window !== "undefined" && !window.location.pathname.startsWith("/admin/login")) {
        window.location.href = "/admin/login?expired=1";
      }
    }
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || `Request failed: ${response.status}`);
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export function fetchMembers() {
  return request<Person[]>("/members");
}

export function saveMembers(members: Person[]) {
  return request<Person[]>("/members", {
    method: "PUT",
    body: JSON.stringify(members),
  });
}

export function fetchFamily() {
  return request<Family>("/family");
}

export function saveFamily(family: Family) {
  return request<Family>("/family", {
    method: "PUT",
    body: JSON.stringify(family),
  });
}

export function fetchNews() {
  return request<NewsData>("/news");
}

export function saveNews(news: NewsData) {
  return request<NewsData>("/news", {
    method: "PUT",
    body: JSON.stringify(news),
  });
}

export function loginAdmin(username: string, password: string) {
  return request<{ token: string; user: AuthUser }>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
}

export function fetchCurrentUser() {
  return request<AuthUser>("/auth/me");
}

/** Best-effort: tells the backend to record a logout in the audit log. */
export function logoutAdmin() {
  return request<{ message: string }>("/auth/logout", { method: "POST" });
}

export function fetchUsers() {
  return request<AuthUser[]>("/users");
}

export type TeamMember = {
  id: number;
  username: string;
  displayName: string;
  role: "admin" | "editor";
  photoUrl: string;
  bio: string;
  email: string;
  phone: string;
};

export function fetchTeam() {
  return request<TeamMember[]>("/team");
}

export function createUser(input: { username: string; email: string; password: string; role: "admin" | "editor" }) {
  return request<AuthUser>("/users", { method: "POST", body: JSON.stringify(input) });
}

export function updateUser(
  id: number,
  input: { email?: string; role?: "admin" | "editor"; password?: string; displayName?: string; photoUrl?: string; bio?: string; phone?: string }
) {
  return request<AuthUser>(`/users/${id}`, { method: "PUT", body: JSON.stringify(input) });
}

export function deleteUser(id: number) {
  return request<void>(`/users/${id}`, { method: "DELETE" });
}

export function changePassword(currentPassword: string, newPassword: string) {
  return request<{ message: string }>("/auth/change-password", {
    method: "POST",
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export function forgotPassword(email: string) {
  return request<{ message: string }>("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export function resetPassword(token: string, password: string) {
  return request<{ message: string }>("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({ token, password }),
  });
}

/** Maximum size for any image upload. The backend enforces the same cap. */
export const MAX_IMAGE_UPLOAD_BYTES = 1024 * 1024; // 1 MB
export const MAX_IMAGE_UPLOAD_LABEL = "1 MB";

/**
 * Validate an image file before upload. Returns an error message string when the
 * file is not a valid image or exceeds the size cap, or `null` when it's fine.
 * Use this at every photo-upload entry point so the limit is consistent.
 */
export function validateImageUpload(file: File): string | null {
  if (!file.type.startsWith("image/")) return "Please select a valid image file.";
  if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    return `Image is too large (${mb} MB). Please choose an image under ${MAX_IMAGE_UPLOAD_LABEL}.`;
  }
  return null;
}

export function uploadPhoto(fileName: string, base64Data: string) {
  return request<{ url: string }>("/upload", {
    method: "POST",
    body: JSON.stringify({ fileName, base64Data }),
  });
}

/** Read a File as a base64 data URL. */
export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("Failed to read file."));
    reader.readAsDataURL(file);
  });
}

/** Read an image File and upload it, returning the stored URL. */
export async function uploadImageFile(file: File): Promise<string> {
  const error = validateImageUpload(file);
  if (error) throw new Error(error);
  const base64Data = await readFileAsDataUrl(file);
  const { url } = await uploadPhoto(file.name, base64Data);
  return url;
}

/** Download a full .zip backup (data + photos) and trigger a browser save. */
export async function downloadBackup(): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/backup`, { headers: { ...authHeaders(), ...tenantHeaders() } });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || `Backup failed: ${response.status}`);
  }
  const blob = await response.blob();
  const disposition = response.headers.get("Content-Disposition") || "";
  const match = /filename="?([^"]+)"?/.exec(disposition);
  const filename = match ? match[1] : `hamro-backup-${new Date().toISOString().slice(0, 10)}.zip`;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export type RestoreResult = { message: string; counts: { members: number | null; users: number | null; photos: number } };

/** Restore everything from a .zip produced by downloadBackup(). Overwrites current data. */
export async function restoreBackup(file: File): Promise<RestoreResult> {
  const response = await fetch(`${API_BASE_URL}/restore`, {
    method: "POST",
    headers: { ...authHeaders(), ...tenantHeaders(), "Content-Type": "application/zip" },
    body: file,
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.message || `Restore failed: ${response.status}`);
  return body as RestoreResult;
}

export type AuditEntry = {
  id: string;
  at: string;
  actorId: number | null;
  actorUsername: string;
  action: string;
  detail: string;
  ip: string;
};

export function fetchAuditLog(limit = 200) {
  return request<AuditEntry[]>(`/audit?limit=${limit}`);
}

export function clearAuditLog() {
  return request<{ message: string }>("/audit", { method: "DELETE" });
}

export function resolvePhotoUrl(photo?: string): string | undefined {
  if (!photo) return undefined;
  if (photo.startsWith("http://") || photo.startsWith("https://") || photo.startsWith("data:")) {
    return photo;
  }
  if (photo.startsWith("/uploads")) {
    return `${API_BASE_URL}${photo}`;
  }
  return photo;
}
