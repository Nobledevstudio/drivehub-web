import type { CarItem } from "../data/carData";

/**
 * Listings filters live in the URL (/listings?listingType=rent&brand=Toyota&page=2), so Back,
 * refresh and shared links keep them. The same keys are sent to GET /api/cars, which does the
 * filtering, sorting and paging. See backend/services/carServices.js buildPublicFilter.
 */
export const FILTER_KEYS = [
  "q",
  "listingType",
  "brand",
  "type",
  "location",
  "fuel",
  "transmission",
  "minYear",
  "minPrice",
  "maxPrice",
] as const;

export type FilterKey = (typeof FILTER_KEYS)[number];
export type ListingMode = "all" | "buy" | "rent";

export type SortOption = "newest" | "price-low" | "price-high" | "year-newest" | "year-oldest" | "popular";

export const SORT_OPTIONS: { value: SortOption; label: string; needsMode?: boolean }[] = [
  { value: "newest", label: "Newest listed" },
  { value: "price-low", label: "Price: low to high", needsMode: true },
  { value: "price-high", label: "Price: high to low", needsMode: true },
  { value: "year-newest", label: "Year: newest first" },
  { value: "year-oldest", label: "Year: oldest first" },
  { value: "popular", label: "Top rated" },
];

export const PAGE_SIZE = 12;

/** Response of GET /api/cars/filters. */
export interface CarFilterOptions {
  brands: string[];
  types: string[];
  locations: string[];
  fuels: string[];
  transmissions: string[];
  years: number[];
  price: Record<"buy" | "rent", { min: number; max: number }>;
}

export interface Pagination {
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export const getMode = (params: URLSearchParams): ListingMode => {
  const mode = params.get("listingType");
  return mode === "buy" || mode === "rent" ? mode : "all";
};

/** Query params for GET /api/cars from the page URL. */
export const toApiParams = (params: URLSearchParams): Record<string, string> => {
  const api: Record<string, string> = { limit: String(PAGE_SIZE) };
  for (const key of [...FILTER_KEYS, "sort", "page"]) {
    const value = params.get(key);
    if (value) api[key] = value;
  }
  return api;
};

export const countActiveFilters = (params: URLSearchParams) => {
  const keys = new Set(FILTER_KEYS.filter((key) => key !== "q" && key !== "listingType" && params.get(key)));
  // A price range counts once.
  if (keys.has("minPrice") && keys.has("maxPrice")) keys.delete("minPrice");
  return keys.size;
};

// ---------- Price presets ----------

export interface PricePreset {
  value: string; // "min-max", max empty for open-ended
  label: string;
  min: number;
  max: number | null;
}

const BOUNDS: Record<"buy" | "rent", number[]> = {
  rent: [30_000, 50_000, 100_000, 200_000],
  buy: [5_000_000, 10_000_000, 20_000_000, 50_000_000],
};

/** Short naira amounts for compact labels: ₦30k, ₦5M, ₦2.5M. */
export const formatNairaShort = (value: number) => {
  if (value >= 1_000_000) return `₦${+(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `₦${+(value / 1_000).toFixed(1)}k`;
  return `₦${value}`;
};

/** Price bands for a mode, keeping only bands that overlap the listed price range. */
export const getPricePresets = (mode: "buy" | "rent", range?: { min: number; max: number }): PricePreset[] => {
  const suffix = mode === "rent" ? "/day" : "";
  const b = BOUNDS[mode];
  const presets: PricePreset[] = [
    { min: 0, max: b[0], label: `Under ${formatNairaShort(b[0])}${suffix}` },
    ...b.slice(0, -1).map((low, i) => ({
      min: low,
      max: b[i + 1],
      label: `${formatNairaShort(low)} – ${formatNairaShort(b[i + 1])}${suffix}`,
    })),
    { min: b[b.length - 1], max: null, label: `${formatNairaShort(b[b.length - 1])}+${suffix}` },
  ].map((preset) => ({ ...preset, value: `${preset.min}-${preset.max ?? ""}` }));

  if (!range || range.max <= 0) return presets;
  return presets.filter((p) => p.min <= range.max && (p.max === null || p.max >= range.min));
};

export const priceValue = (params: URLSearchParams) => {
  const min = params.get("minPrice");
  const max = params.get("maxPrice");
  return min || max ? `${min ?? 0}-${max ?? ""}` : "";
};

// ---------- Display helpers ----------

/** The price a car is listed at: buy price for sale listings, daily rate otherwise. */
export const getListingPrice = (car: CarItem): number | undefined =>
  car.listingType === "buy" ? car.pricing?.buy : car.pricing?.rent;

export const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

export const formatNaira = (value: number) => `₦${value.toLocaleString()}`;
