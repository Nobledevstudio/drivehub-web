import { useEffect, useState } from "react";
import { ChevronDown, Search, X } from "lucide-react";
import {
  capitalize,
  getPricePresets,
  priceValue,
  type CarFilterOptions,
  type FilterKey,
  type ListingMode,
} from "../utils/carFilters";

interface FilterBarProps {
  params: URLSearchParams;
  options: CarFilterOptions | null;
  activeCount: number;
  onChange: (updates: Partial<Record<FilterKey, string>>) => void;
  onClear: () => void;
}

const MODES: { value: ListingMode; label: string }[] = [
  { value: "all", label: "All" },
  { value: "buy", label: "Buy" },
  { value: "rent", label: "Rent" },
];

const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-1";

interface PillSelectProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}

/** Native select styled as a filter pill. Shows the label when empty, the choice when set. */
const PillSelect = ({ label, value, onChange, options }: PillSelectProps) => {
  const active = value !== "";
  // Keep a value from a shared link selectable even if no current car has it.
  const all = active && !options.some((o) => o.value.toLowerCase() === value.toLowerCase())
    ? [...options, { value, label: value }]
    : options;

  return (
    <div className="relative shrink-0">
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`appearance-none cursor-pointer rounded-full border py-2 pl-4 pr-9 text-sm font-sans transition-colors ${focusRing} ${
          active
            ? "border-brand bg-amber-50 text-gray-900 font-medium"
            : "border-gray-300 bg-white text-gray-700 hover:border-gray-400"
        }`}>
        <option value="">{active ? `Any ${label.toLowerCase()}` : label}</option>
        {all.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
    </div>
  );
};

const toOptions = (values: (string | number)[] = [], format: (v: string) => string = (v) => v) =>
  values.map((v) => ({ value: String(v), label: format(String(v)) }));

const FilterBar = ({ params, options, activeCount, onChange, onClear }: FilterBarProps) => {
  const urlQuery = params.get("q") ?? "";
  const mode = (["buy", "rent"].includes(params.get("listingType") ?? "") ? params.get("listingType") : "all") as ListingMode;

  // Search text is local while typing; it reaches the URL (and the API) after a short pause.
  const [text, setText] = useState(urlQuery);
  const [syncedQuery, setSyncedQuery] = useState(urlQuery);
  if (urlQuery !== syncedQuery) {
    // The URL changed elsewhere (Clear all, Back button): show its value.
    setSyncedQuery(urlQuery);
    setText(urlQuery);
  }

  useEffect(() => {
    if (text.trim() === urlQuery) return;
    const timer = setTimeout(() => onChange({ q: text.trim() }), 400);
    return () => clearTimeout(timer);
  }, [text, urlQuery, onChange]);

  const get = (key: FilterKey) => params.get(key) ?? "";
  const pricePresets = mode === "all" ? [] : getPricePresets(mode, options?.price[mode]);

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row gap-3">

        {/* Search */}
        <form
          role="search"
          className="relative flex-1"
          onSubmit={(event) => {
            event.preventDefault();
            onChange({ q: text.trim() });
          }}>
          <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Search brand, model or location"
            aria-label="Search cars"
            className="w-full rounded-full border border-gray-300 bg-white py-2.5 pl-11 pr-10 text-sm font-sans placeholder:text-gray-400 focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100 [&::-webkit-search-cancel-button]:hidden"
          />
          {text && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setText("");
                onChange({ q: "" });
              }}
              className={`absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-gray-400 hover:text-gray-700 cursor-pointer ${focusRing}`}>
              <X className="h-4 w-4" />
            </button>
          )}
        </form>

        {/* Buy / Rent */}
        <div role="group" aria-label="Listing type" className="flex shrink-0 rounded-full bg-gray-100 p-1">
          {MODES.map((m) => (
            <button
              key={m.value}
              type="button"
              aria-pressed={mode === m.value}
              // Price bands differ by mode, so switching clears the price filter.
              onClick={() => onChange({ listingType: m.value === "all" ? "" : m.value, minPrice: "", maxPrice: "" })}
              className={`flex-1 sm:flex-none rounded-full px-5 py-1.5 text-sm font-medium font-sans cursor-pointer transition-colors ${focusRing} ${
                mode === m.value ? "bg-brand text-on-brand shadow-sm" : "text-gray-600 hover:text-gray-900"
              }`}>
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Filter pills: one row, scrolls sideways on small screens */}
      <div className="-mx-4 px-4 flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <PillSelect label="Brand" value={get("brand")} onChange={(v) => onChange({ brand: v })} options={toOptions(options?.brands)} />
        <PillSelect label="Body type" value={get("type")} onChange={(v) => onChange({ type: v })} options={toOptions(options?.types)} />
        {mode !== "all" && (
          <PillSelect
            label="Price"
            value={priceValue(params)}
            onChange={(v) => {
              const [min = "", max = ""] = v.split("-");
              onChange({ minPrice: min === "0" ? "" : min, maxPrice: max });
            }}
            options={pricePresets.map((p) => ({ value: p.value, label: p.label }))}
          />
        )}
        <PillSelect
          label="Year"
          value={get("minYear")}
          onChange={(v) => onChange({ minYear: v })}
          options={toOptions(options?.years, (y) => `${y} & newer`)}
        />
        <PillSelect label="Fuel" value={get("fuel")} onChange={(v) => onChange({ fuel: v })} options={toOptions(options?.fuels, capitalize)} />
        <PillSelect label="Transmission" value={get("transmission")} onChange={(v) => onChange({ transmission: v })} options={toOptions(options?.transmissions, capitalize)} />
        <PillSelect label="Location" value={get("location")} onChange={(v) => onChange({ location: v })} options={toOptions(options?.locations)} />

        {activeCount > 0 && (
          <button
            type="button"
            onClick={onClear}
            className={`shrink-0 rounded-full px-3 py-2 text-sm font-medium text-gray-700 underline underline-offset-4 hover:text-gray-900 cursor-pointer ${focusRing}`}>
            Clear all ({activeCount})
          </button>
        )}
      </div>
    </div>
  );
};

export default FilterBar;
