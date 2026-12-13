import { api } from "./api";
import type { CarItem } from "../data/carData";

export interface DealerTransaction {
  _id: string;
  car: string;
  user?: { name: string };
  createdAt: string;
  status: string;
  paymentStatus: string;
  subtotal?: number;
}

export interface DealerOverview {
  cars: number;
  bookings: number;
  purchases: number;
  customers: number;
  vehicles: CarItem[];
  rentals: DealerTransaction[];
  sales: DealerTransaction[];
  requests: { _id: string; car: string; kind: string; status: string; createdAt: string }[];
}

export async function getDealerOverview(signal: AbortSignal): Promise<DealerOverview> {
  const { data } = await api.get<{ data: DealerOverview }>("/dealer/stats", { signal, timeout: 15000 });
  if (!Array.isArray(data.data?.vehicles)) throw new Error("Inventory unavailable");
  return data.data;
}

export type VehicleInput = Pick<CarItem, "brand" | "model" | "year" | "description" | "type" | "color" | "location" | "fuel" | "airConditioning"> & {
  transmission: CarItem["transmission"] | null;
  seats: number | null;
  listingType: "buy" | "rent";
  pricing: { buy?: number; rent?: number };
};

/** POST /cars/create (multipart). Images go in the "images" field: up to 6, image/*, 5 MB each. New listings start pending. */
export async function createDealerVehicle(input: VehicleInput, images: File[]): Promise<CarItem> {
  const form = new FormData();
  for (const [key, value] of Object.entries(input)) {
    if (value == null || key === "pricing") continue;
    form.append(key, String(value));
  }
  for (const [mode, price] of Object.entries(input.pricing)) if (price != null) form.append(`pricing[${mode}]`, String(price));
  images.forEach(file => form.append("images", file));
  const { data } = await api.post<{ data: CarItem }>("/cars/create", form, { timeout: 120000 });
  return data.data;
}

/** PUT /cars/update/:id (JSON, owner only). Images cannot change here. Any edit returns the listing to pending review. */
export async function updateDealerVehicle(id: string, input: VehicleInput): Promise<CarItem> {
  const { data } = await api.put<{ data: CarItem }>("/cars/update/" + id, input, { timeout: 15000 });
  return data.data;
}

/** Server checks ownership and refuses vehicles with booking, purchase or inspection history. */
export async function deleteDealerVehicle(id: string) {
  await api.delete("/cars/delete/" + id);
}
