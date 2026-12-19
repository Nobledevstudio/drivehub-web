import { useSyncExternalStore } from "react";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: "admin" | "customer" | "dealer";
  isApproved: boolean;
  wishlist?: string[];
  profileImage?: string;
  avatar?: string;
  /** Dealers only: details given at sign-up. */
  businessName?: string;
  location?: string;
}

export interface Session {
  user: SessionUser;
  token: string;
}

function readSession() {
  try {
    const storage = sessionStorage.getItem("token") ? sessionStorage : localStorage;
    const token = storage.getItem("token");
    const user: SessionUser = JSON.parse(storage.getItem("user") || "null");
    if (!token || !user?.id || !["admin", "customer", "dealer"].includes(user.role)) return null;
    return { token, user, storage };
  } catch {
    return null;
  }
}

export const getToken = () => readSession()?.token ?? null;
export const getCurrentUser = () => readSession()?.user ?? null;

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener("drivehub-session", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("drivehub-session", listener);
  };
}

export function useSessionToken() {
  return useSyncExternalStore(subscribe, getToken);
}

function userSnapshot() {
  return JSON.stringify(getCurrentUser());
}

export function useSessionUser(): SessionUser | null {
  return JSON.parse(useSyncExternalStore(subscribe, userSnapshot));
}

function removeKeys(storage: Storage) {
  storage.removeItem("token");
  storage.removeItem("user");
}

export function clearSession(token: string) {
  for (const storage of [sessionStorage, localStorage]) {
    if (storage.getItem("token") === token) removeKeys(storage);
  }
  window.dispatchEvent(new Event("drivehub-session"));
}

export function saveSession({ token, user }: Session, remember: boolean) {
  if (!token || !user?.id || !["admin", "customer", "dealer"].includes(user.role)) {
    throw new Error("Invalid session");
  }
  const storage = remember ? localStorage : sessionStorage;
  removeKeys(sessionStorage);
  removeKeys(localStorage);
  storage.setItem("user", JSON.stringify(user));
  storage.setItem("token", token);
  window.dispatchEvent(new Event("drivehub-session"));
}

/** Swaps in a new token (after a password change) in whichever storage holds the current one. */
export function replaceToken(oldToken: string, token: string, user: SessionUser) {
  const current = readSession();
  if (current?.token !== oldToken || !token) return;
  current.storage.setItem("token", token);
  current.storage.setItem("user", JSON.stringify(user));
  window.dispatchEvent(new Event("drivehub-session"));
}

export function updateUser(token: string, user: SessionUser) {
  const current = readSession();
  if (current?.token !== token) return;
  current.storage.setItem("user", JSON.stringify(user));
  window.dispatchEvent(new Event("drivehub-session"));
}
