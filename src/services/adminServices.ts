import type { CarItem } from "../data/carData";
// services/adminService.js
import type { User } from "../pages/admin/Users";
import { api } from "./api";

export const getDashboardStats = async () => {
  const response = await api.get("/admin/stats");
  return response.data.data;
};

export const getCarStatus = async () => {
  const response = await api.get("/admin/car-status");
  return response.data.data;
};

export const getRecentActivties = async () => {
  const response = await api.get("/admin/recent");
  return response.data.data;
};


export const getRecentCars = async () => {
  const response = await api.get("/admin/recent-cars");
  return response.data;
};

export const getUsersStats = async () => {
  const response = await api.get("/admin/users/stats");
  return response.data;
};

export const getUsers = async (): Promise<User[]> => {
  const response = await api.get("/admin/users");
  return response.data.users;
};

export type UserInput = Pick<User, "name" | "email" | "phone" | "role" | "status" | "businessName" | "registrationNumber" | "location"> & { password?: string };

export async function saveUser(input: UserInput, id?: string): Promise<User> {
  const response = id
    ? await api.patch("/admin/users/" + id, input)
    : await api.post("/admin/users", input);
  return response.data.user;
}

export async function deleteUser(id: string) {
  await api.delete("/admin/users/" + id);
}

export const getCarsStats = async () => {
  const response = await api.get("/admin/cars/stats");
  return response.data.data;
};

export async function moderateVehicle(car: CarItem, change: { status: CarItem["status"] } | { approvalStatus: CarItem["approvalStatus"] }): Promise<CarItem> {
  const response = await api.patch("/admin/cars/" + car._id, { ...change, updatedAt: car.updatedAt });
  return response.data.data;
}

export async function deleteVehicle(id: string) {
  await api.delete("/cars/delete/" + id);
}

export const getAllCars = async (): Promise<CarItem[]> => {
  const response = await api.get("/admin/cars");
  return response.data.data;
};

export const getBookingsStats = async () => {
  const response = await api.get("/admin/bookings/stats");
  return response.data.data;
};

export const getPurchasesStats = async () => {
  const response = await api.get("/admin/purchases/stats");
  return response.data.data;
};
export const decideRental = async (id: string, updatedAt: string, decision: "approve" | "reject") => {
  const response = await api.patch("/admin/bookings/" + id, { decision, updatedAt }, { timeout: 15000 });
  return response.data.data;
};

export const getAdminBookings = async (signal?: AbortSignal) => {
  const response = await api.get("/admin/bookings", { signal, timeout: 15000 });
  if (!Array.isArray(response.data.data)) throw new Error("Invalid rentals response");
  return response.data.data;
};
export const getAdminPurchases = async () => {
  const response = await api.get("/admin/purchases");
  return response.data.purchases;
};

