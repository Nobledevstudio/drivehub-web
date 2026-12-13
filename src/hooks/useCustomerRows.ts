import { useEffect, useState } from "react";
import { api } from "../services/api";
import { getCurrentUser, getToken, updateUser } from "../services/authServices";
import type { CarItem } from "../data/carData";

export interface Activity {
  _id: string;
  car: Pick<CarItem, "brand" | "model"> | null;
  kind?: string;
  createdAt: string;
  status: string;
  startDate?: string;
  scheduledAt?: string;
}

export function useCustomerRows<T>(path: string, key = "data") {
  const [rows, setRows] = useState<T[]>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    api.get(path, {signal: controller.signal, timeout: 15000}).then(({data}) => {
      if (!Array.isArray(data[key])) throw new Error("Unexpected response");
      if (!controller.signal.aborted) setRows(data[key]);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [path, key, attempt]);
  return { rows, failed, retry: () => { setFailed(false); setAttempt(n => n + 1); } };
}

export function useWishlist() {
  const result = useCustomerRows<CarItem>("/vehicle-requests/wishlist");
  const { rows } = result;
  useEffect(() => {
    const user = getCurrentUser();
    const token = getToken();
    if (!rows || !user || !token) return;
    const ids = rows.map(car => car._id);
    const wishlist = [...new Set([...(user.wishlist ?? []), ...ids])];
    if (wishlist.length !== user.wishlist?.length) updateUser(token, {...user, wishlist});
  }, [rows]);
  return result;
}
