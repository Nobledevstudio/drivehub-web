import { useCallback, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import Button from "../components/ui/Button";
import Car from "../components/Car";
import CarGridSkeleton from "../components/CarGridSkeleton";
import FilterBar from "../components/FilterBar";
import { useCarFilterOptions, useCarSearch } from "../hooks/useCar";
import {
    SORT_OPTIONS,
    countActiveFilters,
    getMode,
    toApiParams,
    type FilterKey,
    type SortOption,
} from "../utils/carFilters";


const Listings = () => {

    const [searchParams, setSearchParams] = useSearchParams();
    const options = useCarFilterOptions();
    const apiParams = useMemo(() => toApiParams(searchParams), [searchParams]);
    const { cars, pagination, loading, error, reload } = useCarSearch(apiParams);

    const mode = getMode(searchParams);
    const sort = (searchParams.get("sort") ?? "newest") as SortOption;
    const activeCount = countActiveFilters(searchParams);
    const hasQuery = activeCount > 0 || !!searchParams.get("q");
    const total = pagination?.total ?? 0;
    const page = pagination?.page ?? 1;
    const pages = pagination?.pages ?? 1;

    /** Updates URL params; any filter change returns to page 1. Empty values are removed. */
    const updateParams = useCallback((updates: Partial<Record<FilterKey | "sort" | "page", string>>) => {
        setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            for (const [key, value] of Object.entries(updates)) {
                if (value) next.set(key, value);
                else next.delete(key);
            }
            if (!("page" in updates)) next.delete("page");
            // Price sorting needs a mode (rent and sale prices are different scales).
            if (getMode(next) === "all" && next.get("sort")?.startsWith("price")) next.delete("sort");
            return next;
        // Typing in search replaces the history entry instead of adding one per pause.
        }, { replace: Object.keys(updates).length === 1 && "q" in updates });
    }, [setSearchParams]);

    const clearFilters = () => {
        setSearchParams((prev) => {
            const next = new URLSearchParams();
            // Keep the mode and sort; clear everything else.
            for (const key of ["listingType", "sort"]) {
                const value = prev.get(key);
                if (value) next.set(key, value);
            }
            return next;
        });
    };

    const goToPage = (target: number) => {
        updateParams({ page: target > 1 ? String(target) : "" });
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    // A page number past the end (e.g. after filters shrink the results) returns to the last page.
    useEffect(() => {
        if (pagination && pagination.page > pagination.pages && pagination.total > 0) {
            updateParams({ page: String(pagination.pages) });
        }
    }, [pagination, updateParams]);

    const firstLoad = loading && !pagination;

    return (
        <section className="max-w-7xl mx-auto px-4 py-8">

            <div className="mb-6">
                <h1 className="text-2xl md:text-3xl font-bold text-gray-900 font-heading">
                    {mode === "rent" ? "Cars for rent" : mode === "buy" ? "Cars for sale" : "Browse cars"}
                </h1>
                <p className="text-sm text-gray-500 mt-1 font-sans">
                    Verified vehicles from trusted dealers across Nigeria.
                </p>
            </div>

            {/* FILTERS (stays in view while scrolling) */}
            <div className="sticky top-0 z-30 -mx-4 px-4 py-3 bg-white/95 backdrop-blur border-b border-gray-100">
                <FilterBar
                    params={searchParams}
                    options={options}
                    activeCount={activeCount}
                    onChange={updateParams}
                    onClear={clearFilters}
                />
            </div>

            {/* RESULTS HEADER */}
            <div className="flex items-center justify-between gap-4 py-5">
                <p className="text-sm text-gray-600 font-sans" aria-live="polite">
                    {firstLoad ? <span className="block h-4 w-20 rounded-md bg-gray-200 animate-pulse" aria-hidden="true" /> : (
                        <><span className="font-semibold text-gray-900">{total.toLocaleString()}</span> {total === 1 ? "car" : "cars"}</>
                    )}
                </p>

                <div className="relative">
                    <label htmlFor="listings-sort" className="sr-only">Sort by</label>
                    <select
                        id="listings-sort"
                        value={sort}
                        onChange={(event) => updateParams({ sort: event.target.value === "newest" ? "" : event.target.value })}
                        className="appearance-none cursor-pointer bg-transparent py-1.5 pl-2 pr-7 text-sm font-medium text-gray-900 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400">
                        {SORT_OPTIONS.filter((o) => !o.needsMode || mode !== "all").map((o) => (
                            <option key={o.value} value={o.value}>{o.label}</option>
                        ))}
                    </select>
                    <ChevronDown aria-hidden className="pointer-events-none absolute right-1 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
                </div>
            </div>

            {/* RESULTS */}
            {firstLoad ? (
                <CarGridSkeleton count={8} label="Loading cars" className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6" />
            ) : error ? (
                <div role="alert" className="py-16 text-center border border-dashed border-gray-200 rounded-2xl">
                    <p className="text-gray-800 font-medium mb-1">We couldn't load cars</p>
                    <p className="text-sm text-gray-500 mb-5">Check your connection and try again.</p>
                    <Button variant="neutral" size="sm" onClick={reload}>Try again</Button>
                </div>
            ) : cars.length === 0 ? (
                <div className="py-16 px-6 text-center border border-dashed border-gray-200 rounded-2xl">
                    <p className="text-gray-900 font-semibold font-heading text-lg">
                        {hasQuery ? "No cars match your search" : "No cars listed yet"}
                    </p>
                    <p className="text-sm text-gray-500 mt-2 mb-5">
                        {hasQuery ? "Try fewer filters or a different search." : "Check back soon for new listings."}
                    </p>
                    {hasQuery && (
                        <Button size="sm" onClick={clearFilters}>Clear search and filters</Button>
                    )}
                </div>
            ) : (
                <div
                    aria-busy={loading}
                    className={`grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6 transition-opacity ${loading ? "opacity-50" : ""}`}>
                    {cars.map((car) => (
                        <Car key={car._id} car={car} />
                    ))}
                </div>
            )}

            {/* PAGINATION */}
            {!error && pages > 1 && (
                <nav aria-label="Pagination" className="flex items-center justify-center gap-4 mt-10">
                    <Button variant="neutral" size="sm" pill disabled={page <= 1 || loading} onClick={() => goToPage(page - 1)}>
                        <ChevronLeft className="w-4 h-4" /> Previous
                    </Button>
                    <span className="text-sm text-gray-600 font-sans">
                        Page <span className="font-medium text-gray-900">{page}</span> of {pages}
                    </span>
                    <Button variant="neutral" size="sm" pill disabled={page >= pages || loading} onClick={() => goToPage(page + 1)}>
                        Next <ChevronRight className="w-4 h-4" />
                    </Button>
                </nav>
            )}

        </section>
    )
}

export default Listings
