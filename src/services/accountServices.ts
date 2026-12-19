import { api } from "./api";
import type { SessionUser } from "./authServices";

/** PATCH /auth/me: name and/or phone. Email, role and approval are not editable. */
/** PATCH /auth/me: name and phone; dealers may also send businessName and location. */
export const updateProfile = async (fields: { name?: string; phone?: string; businessName?: string; location?: string }) =>
  (await api.patch("/auth/me", fields)).data.user as SessionUser;

/** PATCH /auth/me/email: admins only; requires the current password. Not verified by email. */
export const changeEmail = async (email: string, currentPassword: string) =>
  (await api.patch("/auth/me/email", { email, currentPassword })).data.user as SessionUser;

/** PATCH /auth/me/password: returns a new token; sessions on other devices stop working. */
export const changePassword = async (currentPassword: string, newPassword: string) =>
  (await api.patch("/auth/me/password", { currentPassword, newPassword })).data as { token: string; user: SessionUser; message: string };

/** PUT /auth/me/photo: JPG, PNG or WebP up to 2 MB, cropped square on the server. */
export const uploadProfilePhoto = async (file: File) => {
  const form = new FormData();
  form.append("photo", file);
  return (await api.put("/auth/me/photo", form, { timeout: 60000 })).data.user as SessionUser;
};

export const removeProfilePhoto = async () => (await api.delete("/auth/me/photo")).data.user as SessionUser;
