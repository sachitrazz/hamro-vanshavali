import type { Person } from "../types/Person";
import type { Family } from "../types/family";

export const API_BASE_URL = "http://localhost:5000";

export type AuthUser = {
  id: number;
  username: string;
  email: string;
  role: "admin" | "editor";
  createdAt?: string;
};

const TOKEN_KEY = "hamro_admin_token";

function authHeaders(): Record<string, string> {
  if (typeof localStorage === "undefined") return {};
  const token = localStorage.getItem(TOKEN_KEY);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(),
      ...options?.headers,
    },
    ...options,
  });

  if (!response.ok) {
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

export function loginAdmin(username: string, password: string) {
  return request<{ token: string; user: AuthUser }>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
}

export function fetchCurrentUser() {
  return request<AuthUser>("/auth/me");
}

export function fetchUsers() {
  return request<AuthUser[]>("/users");
}

export function createUser(input: { username: string; email: string; password: string; role: "admin" | "editor" }) {
  return request<AuthUser>("/users", { method: "POST", body: JSON.stringify(input) });
}

export function updateUser(
  id: number,
  input: { email?: string; role?: "admin" | "editor"; password?: string }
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

export function uploadPhoto(fileName: string, base64Data: string) {
  return request<{ url: string }>("/upload", {
    method: "POST",
    body: JSON.stringify({ fileName, base64Data }),
  });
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
