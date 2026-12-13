import { api } from "./api";
import type { CarItem } from "../data/carData";
import type { CarFilterOptions, Pagination } from "../utils/carFilters";

export interface CarSearchResult {
  cars: CarItem[];
  pagination: Pagination;
}

/**
 * GET /cars: public, available cars only. Filtering, sorting and paging happen on the server.
 * Params: q, listingType, brand, type, location, fuel, transmission, minYear, maxYear,
 * minPrice, maxPrice (need listingType), hotDeal, exclude, sort, page, limit (max 48).
 */
export const searchCars = async (
  params: Record<string, string>,
  signal?: AbortSignal,
): Promise<CarSearchResult> => {
  const response = await api.get("/cars", { params, signal });
  const cars: CarItem[] = Array.isArray(response.data.data) ? response.data.data : [];
  return {
    cars,
    pagination: response.data.pagination ?? { total: cars.length, page: 1, limit: cars.length, pages: 1 },
  };
};

/** GET /cars/filters: dropdown values and price ranges from available cars. */
export const getCarFilterOptions = async (): Promise<CarFilterOptions> => {
  const response = await api.get("/cars/filters");
  return response.data.data;
};

/** GET /cars/view/:id. Responds 404 with { message: "Car Not Found" } for unknown or malformed IDs. */
export const getCarById = async (id: string): Promise<CarItem> => {
  const response = await api.get(`/cars/view/${encodeURIComponent(id)}`);
  return response.data.data;
};
