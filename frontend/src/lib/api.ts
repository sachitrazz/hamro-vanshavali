import type { Person } from "../types/Person";
import type { Family } from "../types/family";

export const API_BASE_URL = "http://localhost:5000";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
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
  return request<{ token: string; username: string }>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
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
