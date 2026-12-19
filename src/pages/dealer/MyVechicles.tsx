import { useEffect, useRef, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import { BadgeCheck, Car, CarIcon, ChevronRight, CircleCheckBig, CircleX, Clock3, ExternalLink, Pencil, Plus, SearchIcon, Trash2, X } from "lucide-react";
import type { CarItem } from "../../data/carData";
import { deleteDealerVehicle, getDealerOverview } from "../../services/dealerServices";
import { approvals, availability, carName, isPublic, priceLabel, shortDate } from "../../components/admin/vehicleList";
import VehicleFormDialog from "../../components/dealer/VehicleFormDialog";
import { FilterBarSkeleton, HeaderSkeleton, LoadingRegion, TableSkeleton, TileSkeleton } from "../../components/common/PageSkeletons";
import Button from "../../components/ui/Button";
import { buttonClasses } from "../../components/ui/buttonStyles";

const field = "w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100";
const initial = { availability: "", approval: "", listing: "" };
type Filters = typeof initial;

const tones: Record<string, string> = {
  available: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  reserved: "bg-amber-50 text-amber-900 ring-amber-200",
  rented: "bg-blue-50 text-blue-800 ring-blue-200",
  sold: "bg-slate-100 text-slate-700 ring-slate-200",
  pending: "bg-amber-50 text-amber-900 ring-amber-200",
  approved: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  rejected: "bg-red-50 text-red-800 ring-red-200",
};

function Badge({ value }: { value: string }) {
  const Icon = value === "approved" ? BadgeCheck : value === "rejected" ? CircleX : value === "pending" ? Clock3 : null;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium capitalize ring-1 ring-inset ${tones[value] ?? tones.sold}`}>
      {Icon ? <Icon size={14} /> : <span className="size-1.5 rounded-full bg-current" />}
      {value || "Unknown"}
    </span>
  );
}

/** Why a listing is or isn't visible to customers. */
function visibility(car: CarItem) {
  if (isPublic(car)) return "Live on marketplace";
  if (car.approvalStatus === "pending") return "Awaiting admin review";
  if (car.approvalStatus === "rejected") return "Rejected by admin";
  return `Hidden while ${car.status}`;
}

function DeleteDialog({ car, close, onDeleted }: { car: CarItem; close: () => void; onDeleted: (car: CarItem) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  async function confirm() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await deleteDealerVehicle(car._id);
      onDeleted(car);
      toast.success("Vehicle deleted");
      close();
    } catch (err) {
      setError((axios.isAxiosError(err) && err.response?.data?.message) || "Could not delete this vehicle. Please try again.");
      setBusy(false);
    }
  }

  return (
    <dialog ref={ref} aria-labelledby="dealer-delete-title" onCancel={event => { event.preventDefault(); if (!busy) close(); }}
      className="m-auto w-[min(94vw,28rem)] rounded-2xl bg-white p-5 text-sm text-gray-900 shadow-xl backdrop:bg-black/40 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 id="dealer-delete-title" className="font-heading text-xl font-bold">Delete vehicle</h2>
        <button type="button" aria-label="Close" disabled={busy} onClick={close} className="rounded-lg p-2 hover:bg-gray-100"><X size={18} /></button>
      </div>
      <p className="mt-4 wrap-anywhere text-base font-semibold">{car.year} {carName(car)}</p>
      <p className="mt-3 leading-6 text-gray-700">This permanently removes the listing. Vehicles with booking, purchase or inspection history cannot be deleted.</p>
      {error && <p role="alert" className="mt-4 text-red-700">{error}</p>}
      <div className="mt-5 flex flex-wrap justify-end gap-3 border-t border-gray-100 pt-4">
        <Button variant="outline" size="sm" disabled={busy} onClick={close}>Cancel</Button>
        <button type="button" disabled={busy} onClick={confirm}
          className="rounded-lg bg-red-600 px-4 py-2 font-semibold text-white hover:bg-red-700 focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-2 disabled:opacity-60">
          {busy ? "Deleting..." : "Delete vehicle"}
        </button>
      </div>
    </dialog>
  );
}

export default function MyVechicles() {
  const { search, setSearch } = useOutletContext<{ search: string; setSearch: (value: string) => void }>();
  const [cars, setCars] = useState<CarItem[]>([]);
  const [filters, setFilters] = useState(initial);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const [deleting, setDeleting] = useState<CarItem | null>(null);
  const [form, setForm] = useState<{ car?: CarItem } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    getDealerOverview(controller.signal).then(data => {
      setCars(data.vehicles);
      setState("ready");
    }).catch(err => { if (!controller.signal.aborted && !axios.isCancel(err)) setState("error"); });
    return () => controller.abort();
  }, [attempt]);

  if (state === "loading") return (
    <LoadingRegion label="Loading your vehicles…" className="@container w-full space-y-5">
      <HeaderSkeleton title={<h2 className="font-heading text-2xl font-semibold text-gray-900">My Vehicles</h2>} />
      <TileSkeleton className="grid grid-cols-2 gap-3 @[900px]:grid-cols-5" />
      <FilterBarSkeleton fields={3} />
      <TableSkeleton rows={6} columns={6} media />
    </LoadingRegion>
  );
  if (state === "error") return (
    <div className="space-y-4 p-8 text-center" role="alert">
      <p>Unable to load your vehicles. Please check your connection.</p>
      <Button onClick={() => { setState("loading"); setAttempt(n => n + 1); }}>Try again</Button>
    </div>
  );

  const cards: { title: string; icon: typeof CarIcon; filter: Partial<Filters>; count: number }[] = [
    { title: "Total Vehicles", icon: CarIcon, filter: {}, count: cars.length },
    { title: "Live", icon: BadgeCheck, filter: { approval: "live" }, count: cars.filter(isPublic).length },
    { title: "Pending Review", icon: Clock3, filter: { approval: "pending" }, count: cars.filter(c => c.approvalStatus === "pending").length },
    { title: "Rejected", icon: CircleX, filter: { approval: "rejected" }, count: cars.filter(c => c.approvalStatus === "rejected").length },
    { title: "Sold", icon: CircleCheckBig, filter: { availability: "sold" }, count: cars.filter(c => c.status === "sold").length },
  ];
  const selects: [keyof Filters, string, readonly string[]][] = [
    ["availability", "Availability", availability],
    ["approval", "Approval", ["live", ...approvals]],
    ["listing", "Listing", ["buy", "rent"]],
  ];

  const words = search.trim().toLowerCase().split(/\s+/);
  const visible = cars.filter(car => {
    const text = [car._id, carName(car), car.year, car.location, car.color, car.type, car.fuel, car.transmission].join(" ").toLowerCase();
    return words.every(word => text.includes(word)) &&
      (!filters.availability || car.status === filters.availability) &&
      (!filters.approval || (filters.approval === "live" ? isPublic(car) : car.approvalStatus === filters.approval)) &&
      (!filters.listing || car.listingType === filters.listing);
  });
  const filtered = Boolean(search.trim()) || Object.values(filters).some(Boolean);

  function selectCard(filter: Partial<Filters>) {
    setSearch("");
    setFilters({ ...initial, ...filter });
  }

  function saved(car: CarItem, created: boolean) {
    setForm(null);
    if (created) {
      setCars(rows => [car, ...rows]);
      selectCard({});
    } else setCars(rows => rows.map(row => row._id === car._id ? car : row));
  }

  return (
    <div className="@container w-full">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-2xl font-semibold text-gray-900">My Vehicles</h2>
          <p className="mt-1 text-sm text-gray-500">Listings go live once an admin approves them and they are available.</p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm text-gray-500">
            <Link to="/dealer/dashboard" className="hover:underline">Dashboard</Link>
            <ChevronRight size={16} /><span className="font-medium text-gray-900">My Vehicles</span>
          </nav>
          <Button size="sm" onClick={() => setForm({})}><Plus size={16} />Add vehicle</Button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 @[900px]:grid-cols-5">
        {cards.map(({ title, icon: Icon, count, filter }) => {
          const selected = !search && Object.keys(initial).every(k => filters[k as keyof Filters] === (filter[k as keyof Filters] || ""));
          return (
            <button type="button" key={title} aria-pressed={selected} onClick={() => selectCard(filter)}
              className="flex items-center justify-between gap-2 rounded-xl border border-gray-200 bg-white p-3 text-left shadow-sm transition hover:shadow-md focus-visible:ring-2 focus-visible:ring-amber-500 aria-pressed:border-amber-400 @[1100px]:p-5">
              <span><span className="block text-sm font-semibold text-gray-600">{title}</span>
                <span className="mt-1 block text-2xl font-bold text-gray-950">{count}</span></span>
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-amber-50 text-amber-500 @[1100px]:size-12"><Icon size={20} /></span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm @[680px]:grid-cols-4 @[1100px]:grid-cols-[minmax(12rem,2fr)_repeat(3,minmax(0,1fr))]">
        <label className="relative col-span-2 @[680px]:col-span-4 @[1100px]:col-span-1">
          <SearchIcon className="absolute top-1/2 left-3 -translate-y-1/2 text-gray-400" size={16} />
          <input type="search" value={search} onChange={e => setSearch(e.target.value)} aria-label="Search your vehicles"
            placeholder="Search your vehicles..." className={field + " pl-10"} />
        </label>
        {selects.map(([key, label, values], i) => (
          <select key={key} aria-label={label} value={filters[key]} onChange={e => setFilters({ ...filters, [key]: e.target.value })}
            className={field + " capitalize" + (i === 2 ? " col-span-2 @[680px]:col-span-2 @[1100px]:col-span-1" : "")}>
            <option value="">{label}</option>
            {values.map(value => <option key={value} value={value}>{value === "live" ? "Live on marketplace" : value}</option>)}
          </select>
        ))}
      </div>

      <div className="my-4 flex flex-wrap items-center justify-between gap-2 text-sm text-gray-600">
        <span aria-live="polite">{visible.length} of {cars.length} vehicles</span>
        {filtered && <button type="button" onClick={() => selectCard({})} className="font-medium underline">Clear filters</button>}
      </div>

      {!cars.length ? (
        <div className="rounded-xl border border-gray-200 bg-white px-4 py-12 text-center">
          <Car className="mx-auto text-gray-300" size={40} />
          <p className="mt-3 font-heading text-lg font-semibold text-gray-900">No vehicles listed yet</p>
          <p className="mt-1 text-sm text-gray-500">Vehicles you list will appear here with their approval and availability status.</p>
          <Button size="sm" className="mt-4" onClick={() => setForm({})}><Plus size={16} />Add your first vehicle</Button>
        </div>
      ) : !visible.length ? (
        <div className="rounded-xl border border-gray-200 bg-white px-4 py-12 text-center">
          <p className="text-gray-600">No vehicles match your search or filters.</p>
          <Button variant="neutral" size="sm" className="mt-4" onClick={() => selectCard({})}>Clear filters</Button>
        </div>
      ) : (
        <ul className="grid gap-3 @[640px]:grid-cols-2 @[960px]:grid-cols-1 @[960px]:gap-0 @[960px]:overflow-hidden @[960px]:rounded-xl @[960px]:border @[960px]:border-gray-200 @[960px]:bg-white">
          <li aria-hidden="true" className="hidden grid-cols-[minmax(0,2.4fr)_minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.9fr)_15rem] gap-3 bg-gray-50 px-4 py-3 text-xs font-semibold text-gray-600 @[960px]:grid">
            <span>Vehicle</span><span>Price</span><span>Availability</span><span>Approval</span><span>Added</span><span className="text-right">Actions</span>
          </li>
          {visible.map(car => (
            <li key={car._id}
              className="grid min-w-0 grid-cols-2 items-center gap-4 rounded-xl border border-gray-200 bg-white p-4 @[960px]:grid-cols-[minmax(0,2.4fr)_minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.9fr)_15rem] @[960px]:gap-3 @[960px]:rounded-none @[960px]:border-x-0 @[960px]:border-b-0 @[960px]:hover:bg-gray-50/60">
              <div className="col-span-2 flex min-w-0 items-center gap-3 @[960px]:col-span-1">
                <div className="relative grid h-14 w-20 shrink-0 place-items-center overflow-hidden rounded-lg bg-gray-100 text-gray-400">
                  <Car size={24} />
                  {car.images?.[0]?.url && <img className="absolute inset-0 size-full object-cover" loading="lazy" src={car.images[0].url} alt="" onError={e => { e.currentTarget.hidden = true; }} />}
                </div>
                <div className="min-w-0 wrap-anywhere">
                  <p className="font-semibold text-gray-900">{carName(car)}</p>
                  <p className="mt-1 text-xs capitalize text-gray-500">{[car.year, car.color, car.location].filter(Boolean).join(" · ")}</p>
                  <p className={`mt-1 text-xs font-medium ${isPublic(car) ? "text-emerald-700" : "text-gray-500"}`}>{visibility(car)}</p>
                </div>
              </div>
              <div className="col-span-2 wrap-anywhere text-sm @[960px]:col-span-1">
                <span className="mb-1 block text-xs text-gray-500 @[960px]:hidden">Price</span>
                <span className="font-medium tabular-nums">{priceLabel(car)}</span>
                <span className="mt-0.5 block text-xs capitalize text-gray-500">For {car.listingType}</span>
              </div>
              <div><span className="mb-1 block text-xs text-gray-500 @[960px]:hidden">Availability</span><Badge value={car.status} /></div>
              <div><span className="mb-1 block text-xs text-gray-500 @[960px]:hidden">Approval</span><Badge value={car.approvalStatus} /></div>
              <div className="col-span-2 text-xs text-gray-500 @[960px]:col-span-1"><span className="@[960px]:hidden">Added </span>{shortDate(car.createdAt)}</div>
              <div className="col-span-2 flex flex-wrap justify-end gap-2 border-t border-gray-100 pt-3 @[960px]:col-span-1 @[960px]:border-0 @[960px]:pt-0">
                {car.approvalStatus === "approved" && (
                  <Link to={`/car/${car._id}`} target="_blank" rel="noopener" aria-label={`View listing for ${carName(car)} (opens in new tab)`}
                    className={buttonClasses({ variant: "neutral", size: "sm", className: "px-3" })}>
                    <ExternalLink size={14} />View
                  </Link>
                )}
                <Button variant="neutral" size="sm" className="px-3" onClick={() => setForm({ car })} aria-label={`Edit ${carName(car)}`}>
                  <Pencil size={14} />Edit
                </Button>
                <button type="button" onClick={() => setDeleting(car)} aria-label={`Delete ${carName(car)}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 focus-visible:ring-2 focus-visible:ring-red-400">
                  <Trash2 size={14} />Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {form && <VehicleFormDialog car={form.car} onClose={() => setForm(null)} onSaved={saved}
        types={[...new Set(cars.map(c => c.type?.trim()).filter(Boolean))].sort()} />}
      {deleting && <DeleteDialog car={deleting} close={() => setDeleting(null)}
        onDeleted={car => setCars(rows => rows.filter(row => row._id !== car._id))} />}
    </div>
  );
}
