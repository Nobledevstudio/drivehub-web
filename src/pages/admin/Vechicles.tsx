import { BadgeCheck, CarIcon, ChevronRight, CircleCheckBig, CircleX, Clock3, DownloadIcon, SearchIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { getAllCars } from "../../services/adminServices";
import type { CarItem } from "../../data/carData";
import { FilterBarSkeleton, HeaderSkeleton, LoadingRegion, TableSkeleton, TileSkeleton } from "../../components/common/PageSkeletons";
import Button from "../../components/ui/Button";
import VehiclesTable from "../../components/admin/VechiclesTables";
import { approvals, availability, carName, exportVehicles, isActive } from "../../components/admin/vehicleList";

const field = "w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100";
const options = (values: string[]) => [...new Set(values.map(v => v?.trim().toLowerCase()).filter(Boolean))].sort();
const initial = { availability: "", approval: "", type: "", fuel: "", listing: "" };
type Filters = typeof initial;

export default function Vehicles() {
  const { search, setSearch } = useOutletContext<{ search: string; setSearch: (value: string) => void }>();
  const [cars, setCars] = useState<CarItem[]>([]);
  const [filters, setFilters] = useState(initial);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    getAllCars().then(rows => {
      if (!current) return;
      setCars(rows);
      setState("ready");
    }).catch(() => { if (current) setState("error"); });
    return () => { current = false; };
  }, [attempt]);

  if (state === "loading") return (
    <LoadingRegion label="Loading vehicles…" className="@container w-full space-y-5">
      <HeaderSkeleton title={<h2 className="font-heading text-2xl font-semibold text-gray-900">Vehicles</h2>} actions={0} />
      <TileSkeleton className="grid grid-cols-2 gap-3 @[900px]:grid-cols-5" />
      <FilterBarSkeleton fields={5} />
      <TableSkeleton rows={6} columns={6} media />
    </LoadingRegion>
  );
  if (state === "error") return (
    <div className="space-y-4 p-8 text-center" role="alert">
      <p>Unable to load vehicles. Please check your connection.</p>
      <Button onClick={() => { setState("loading"); setAttempt(n => n + 1); }}>Try again</Button>
    </div>
  );

  const cards: { title: string; icon: typeof CarIcon; filter: Partial<Filters>; count: number }[] = [
    { title: "Total Cars", icon: CarIcon, filter: {}, count: cars.length },
    { title: "Active Cars", icon: BadgeCheck, filter: { approval: "active" }, count: cars.filter(isActive).length },
    { title: "Pending Approval", icon: Clock3, filter: { approval: "pending" }, count: cars.filter(c => c.approvalStatus === "pending").length },
    { title: "Sold Cars", icon: CircleCheckBig, filter: { availability: "sold" }, count: cars.filter(c => c.status === "sold").length },
    { title: "Rejected Cars", icon: CircleX, filter: { approval: "rejected" }, count: cars.filter(c => c.approvalStatus === "rejected").length },
  ];
  const selects: [keyof Filters, string, readonly string[]][] = [
    ["availability", "Availability", availability],
    ["approval", "Approval", [...approvals, "active"]],
    ["listing", "Listing", ["buy", "rent"]],
    ["type", "Type", options(cars.map(c => c.type))],
    ["fuel", "Fuel", options(cars.map(c => c.fuel))],
  ];

  const words = search.trim().toLowerCase().split(/\s+/);
  const visible = cars.filter(car => {
    const text = [carName(car), car._id, car.year, car.location, car.color, car.dealer?.name, car.dealer?.email, car.type, car.fuel].join(" ").toLowerCase();
    return words.every(word => text.includes(word)) &&
      (!filters.availability || car.status === filters.availability) &&
      (!filters.approval || (filters.approval === "active" ? isActive(car) : car.approvalStatus === filters.approval)) &&
      (!filters.type || car.type?.trim().toLowerCase() === filters.type) &&
      (!filters.fuel || car.fuel?.trim().toLowerCase() === filters.fuel) &&
      (!filters.listing || car.listingType === filters.listing);
  });

  function selectCard(filter: Partial<Filters>) {
    setSearch("");
    setFilters({ ...initial, ...filter });
  }

  return (
    <div className="@container w-full">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-2xl font-semibold text-gray-900">Vehicles</h2>
          <p className="mt-1 text-sm text-gray-500">Only approved, available vehicles appear on the marketplace.</p>
        </div>
        <nav className="flex items-center gap-1 text-sm text-gray-500">
          <Link to="/admin/dashboard" className="hover:underline">Dashboard</Link>
          <ChevronRight size={16} /><span className="font-medium text-gray-900">Vehicles</span>
        </nav>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 @[900px]:grid-cols-5">
        {cards.map(({ title, icon: Icon, count, filter }) => {
          const selected = !search && Object.keys(initial).every(k => filters[k as keyof Filters] === (filter[k as keyof Filters] || ""));
          return (
            <button type="button" key={title} aria-pressed={selected}
              onClick={() => selectCard(filter)}
              className="flex items-center justify-between gap-2 rounded-xl border border-gray-200 bg-white p-3 text-left shadow-sm transition hover:shadow-md focus-visible:ring-2 focus-visible:ring-amber-500 aria-pressed:border-amber-400 @[1100px]:p-5">
              <span><span className="block text-sm font-semibold text-gray-600">{title}</span>
                <span className="mt-1 block text-2xl font-bold text-gray-950">{count}</span></span>
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-amber-50 text-amber-500 @[1100px]:size-12"><Icon size={20} /></span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm @[680px]:grid-cols-3 @[1100px]:grid-cols-[minmax(12rem,2fr)_repeat(5,minmax(0,1fr))_auto]">
        <label className="relative col-span-2 @[680px]:col-span-3 @[1100px]:col-span-1">
          <SearchIcon className="absolute top-1/2 left-3 -translate-y-1/2 text-gray-400" size={16} />
          <input type="search" value={search} onChange={e => setSearch(e.target.value)} aria-label="Search vehicles"
            placeholder="Search vehicles..." className={field + " pl-10"} />
        </label>
        {selects.map(([key, label, values]) => (
          <select key={key} className={field + " capitalize"} aria-label={label} value={filters[key]}
            onChange={e => setFilters({ ...filters, [key]: e.target.value })}>
            <option value="">{label}</option>
            {values.map(value => <option key={value} value={value}>{value === "active" ? "Approved, unsold" : value === "suv" ? "SUV" : value}</option>)}
          </select>
        ))}
        <button type="button" disabled={!visible.length} onClick={() => exportVehicles(visible)}
          className="flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium hover:bg-gray-50 disabled:opacity-50">
          <DownloadIcon size={16} />Export
        </button>
      </div>

      <div className="my-4 flex flex-wrap items-center justify-between gap-2 text-sm text-gray-600">
        <span aria-live="polite">{visible.length} of {cars.length} vehicles{filters.approval === "active" && " · Approved and unsold"}</span>
        {(search || Object.values(filters).some(Boolean)) && <button type="button" onClick={() => selectCard({})} className="font-medium underline">Clear filters</button>}
      </div>
      <VehiclesTable cars={visible} onChange={(car, deleted) => setCars(rows => deleted
        ? rows.filter(row => row._id !== car._id)
        : rows.map(row => row._id === car._id ? car : row))} />
    </div>
  );
}
