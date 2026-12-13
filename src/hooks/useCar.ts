import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import type { CarItem } from "../data/carData";
import { getCarById, getCarFilterOptions, searchCars } from "../services/carServices";
import type { CarFilterOptions, Pagination } from "../utils/carFilters";

export type CarLoadState = "loading" | "ready" | "not-found" | "error";

/** Loads one vehicle from GET /cars/view/:id. A 404 becomes "not-found"; anything else "error". */
export const useCar = (id: string | undefined) => {
  const [car, setCar] = useState<CarItem | null>(null);
  const [state, setState] = useState<CarLoadState>("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setState("loading");
      setCar(null);
      if (!id) {
        setState("not-found");
        return;
      }
      try {
        const data = await getCarById(id);
        if (cancelled) return;
        setCar(data);
        setState("ready");
      } catch (error) {
        if (cancelled) return;
        console.error(error);
        setState(axios.isAxiosError(error) && error.response?.status === 404 ? "not-found" : "error");
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [id, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  return { car, state, reload };
};

/** Stable string for a params object, so effects re-run only when values change. */
const paramsKey = (params: Record<string, string | undefined> | null) =>
  params
    ? new URLSearchParams(
        Object.entries(params)
          .filter((entry): entry is [string, string] => !!entry[1])
          .sort(([a], [b]) => a.localeCompare(b)),
      ).toString()
    : null;

/**
 * Searches GET /cars. Pass null to skip (e.g. until a dependency loads).
 * Previous results stay visible while a new search loads; stale responses are aborted.
 */
export const useCarSearch = (params: Record<string, string | undefined> | null) => {
  const key = paramsKey(params);
  const [cars, setCars] = useState<CarItem[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(key !== null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (key === null) return;
    const controller = new AbortController();

    const load = async () => {
      setLoading(true);
      setError(false);
      try {
        const result = await searchCars(Object.fromEntries(new URLSearchParams(key)), controller.signal);
        setCars(result.cars);
        setPagination(result.pagination);
        setLoading(false);
      } catch (err) {
        if (axios.isCancel(err)) return;
        console.error(err);
        setError(true);
        setLoading(false);
      }
    };

    load();
    return () => controller.abort();
  }, [key, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  return { cars, pagination, loading, error, reload };
};

let optionsRequest: Promise<CarFilterOptions> | null = null;

/** Filter dropdown values from GET /cars/filters, fetched once per page load. */
export const useCarFilterOptions = () => {
  const [options, setOptions] = useState<CarFilterOptions | null>(null);

  useEffect(() => {
    let cancelled = false;
    optionsRequest ??= getCarFilterOptions().catch((err) => {
      optionsRequest = null; // allow a retry on the next mount
      throw err;
    });
    optionsRequest
      .then((data) => {
        if (!cancelled) setOptions(data);
      })
      .catch((err) => console.error(err));
    return () => {
      cancelled = true;
    };
  }, []);

  return options;
};
