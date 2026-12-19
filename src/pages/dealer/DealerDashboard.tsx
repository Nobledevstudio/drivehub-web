import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { ArrowRight, CalendarDays, Car, ShoppingBag, Users, RefreshCw, MessageSquare } from "lucide-react";
import { useSessionUser } from "../../services/authServices";
import { getDealerOverview, type DealerOverview } from "../../services/dealerServices";
import { availability, approvals, carName, priceLabel, shortDate, isPublic } from "../../components/admin/vehicleList";
import Button from "../../components/ui/Button";
import StatCard from "../../components/ui/StatCard";
import { buttonClasses } from "../../components/ui/buttonStyles";
import { LoadingRegion, PanelSkeleton, StatCardsSkeleton } from "../../components/common/PageSkeletons";

const titles = { dashboard: "Dashboard", vehicles: "My Vehicles", purchases: "Purchases" };
const panel = "min-w-0 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5";
const heading = "font-heading text-lg font-bold";
const colors = ["bg-emerald-500", "bg-brand", "bg-blue-500", "bg-gray-400"];

function Badge({ value }: { value: string }) {
  const tone = ["approved", "completed", "available", "paid", "confirmed"].includes(value)
    ? "bg-green-100 text-green-800" : ["rejected", "cancelled", "declined"].includes(value)
    ? "bg-red-50 text-red-700" : value === "pending" ? "bg-amber-100 text-amber-900" : "bg-gray-100 text-gray-700";
  return <span className={"inline-block rounded-full px-3 py-1 text-xs font-medium capitalize " + tone}>{value || "Unknown"}</span>;
}

function InventorySummary({ vehicles }: Pick<DealerOverview, "vehicles">) {
  const counts = availability.map(status => vehicles.filter(v => v.status === status).length);
  return <section className={panel}>
    <h2 className={heading}>Vehicle availability</h2>
    <div aria-hidden className="my-5 flex h-3 overflow-hidden rounded-full bg-gray-100">
      {counts.map((count, i) => <div key={availability[i]} className={colors[i]} style={{width: 100 * count / (vehicles.length || 1) + "%"}} />)}
    </div>
    <div className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
      {availability.map((status, i) => <div key={status} className="flex items-center gap-2 capitalize">
        <span className={"size-2.5 rounded-full " + colors[i]} />{status}<strong className="ml-auto">{counts[i]}</strong>
      </div>)}
    </div>
    <h3 className="mt-6 border-t border-gray-100 pt-4 font-semibold">Listing approval</h3>
    <div className="mt-3 flex flex-wrap justify-between gap-3 text-sm">
      {approvals.map(status => <div key={status} className="flex items-center gap-2">
        <Badge value={status} /><strong>{vehicles.filter(v => v.approvalStatus === status).length}</strong>
      </div>)}
    </div>
  </section>;
}

export default function DealerDashboard({ page = "dashboard" }: { page?: keyof typeof titles }) {
  const user = useSessionUser();
  const { search, setSearch } = useOutletContext<{search: string; setSearch: (s: string) => void}>();
  const [data, setData] = useState<DealerOverview>();
  const [error, setError] = useState(false);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    getDealerOverview(controller.signal).then(result => {
      if (!controller.signal.aborted) setData(result);
    }).catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [version]);

  const home = page === "dashboard";
  const query = search.trim().toLowerCase();
  return <div className="space-y-5 wrap-anywhere">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="font-heading text-2xl font-bold sm:text-3xl">{home ? "Welcome back, " + user?.name + " 👋" : titles[page]}</h1>
        {home && <p className="mt-2 text-gray-500">Here’s what’s happening at your dealership.</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="neutral" disabled={!data && !error} onClick={() => {
          setData(undefined); setError(false); setVersion(v => v + 1);
        }}><RefreshCw size={16} />{error ? "Retry" : "Refresh"}</Button>
        {home && <Link to="/dealer/vehicles" className={buttonClasses({size:"sm"})}>My Vehicles <ArrowRight size={16}/></Link>}
      </div>
    </header>
    {query && <Button size="sm" variant="neutral" onClick={() => setSearch("")}>Clear search</Button>}
    {error ? <p role="alert">Could not load your dealership. Please retry.</p> :
      !data ? <LoadingRegion label="Loading your dealership" className="space-y-5"><StatCardsSkeleton className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"/><div className="grid gap-5 xl:grid-cols-2"><PanelSkeleton lines={4}/><PanelSkeleton lines={4}/></div></LoadingRegion> :
      <Overview data={data} page={page} query={query} />}
  </div>;
}

function Overview({data, page, query}: {data: DealerOverview; page: keyof typeof titles; query: string}) {
  const home = page === "dashboard";
  const names = new Map(data.vehicles.map(v => [v._id, carName(v)]));
  const matches = (...fields: unknown[]) => fields.join(" ").toLowerCase().includes(query);
  const vehicles = data.vehicles.filter(v => matches(carName(v), v.year, v.status, v.approvalStatus, v.location, v.listingType));
  const activity = [
    ...data.sales.map(t => ({...t, label:"Sale", path:"purchases", icon:ShoppingBag, customer:t.user?.name})),
    ...data.rentals.map(t => ({...t, status:t.rentalStage ?? t.status, label:"Booking", path:"bookings", icon:CalendarDays, customer:t.user?.name})),
    ...data.requests.map(t => ({...t, label:t.kind, path:"inspections", icon:MessageSquare, customer:undefined, paymentStatus:""})),
  ].filter(t => (home || page === t.path)
    && matches(names.get(t.car), t.customer, t.label, t.status, t.paymentStatus))
    .sort((a,b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  return <>
    {home && <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard title="My Vehicles" value={data.cars} icon={Car}/>
      <StatCard title="Bookings" value={data.bookings} icon={CalendarDays}/>
      <StatCard title="Sales" value={data.purchases} icon={ShoppingBag}/>
      <StatCard title="Customers" value={data.customers} icon={Users}/>
    </div>}
    {page !== "vehicles" && <div className={home ? "grid gap-5 xl:grid-cols-2" : ""}>
      {home && <InventorySummary vehicles={data.vehicles}/>}
      <section className={panel}>
        <h2 className={heading}>{home ? "Recent activity" : "Purchase history"}</h2>
        {!activity.length && <p className="mt-5 text-sm text-gray-500">{query ? "No matching activity." : "No activity yet."}</p>}
        <ul className="mt-2 divide-y divide-gray-100">
          {activity.slice(0, home && !query ? 4 : undefined).map(t => {
            const content = <>
              <span className="rounded-full bg-amber-50 p-2 text-amber-700"><t.icon size={18}/></span>
              <div className="min-w-0 flex-1">
                <p className="font-medium"><span className="capitalize">{t.label}</span> · {names.get(t.car) || "Unknown vehicle"}</p>
                <p className="text-xs text-gray-500">{t.customer && t.customer + " · "}{shortDate(t.createdAt)}</p>
              </div>
              <Badge value={t.status}/>
            </>;
            return <li key={t._id} className="text-sm">{home ?
              <Link className="flex items-center gap-3 py-3 hover:bg-amber-50" to={"/dealer/" + t.path + (t.path==="purchases" ? "?sale="+t._id : "")}>{content}</Link> :
              <div className="flex items-center gap-3 py-3">{content}</div>}</li>;
          })}
        </ul>
      </section>
    </div>}
    {(home || page === "vehicles") && <section className={panel}>
      <div className="flex items-center justify-between gap-2">
        <h2 className={heading}>{home ? "Latest vehicles" : "Inventory"} </h2>
        {home && <Link className="text-sm font-semibold hover:underline" to="/dealer/vehicles">View all →</Link>}
      </div>
      {!vehicles.length && <p className="mt-4 text-sm text-gray-500">{query ? "No matching vehicles." : "Your listings will appear here."}</p>}
      <div className="mt-2 divide-y divide-gray-100">
        {vehicles.slice(0, home && !query ? 5 : undefined).map(v => <details key={v._id}>
          <summary className="cursor-pointer list-none rounded-lg py-4 hover:bg-gray-50">
            <div className="grid items-center gap-3 text-sm md:grid-cols-[2fr_1.4fr_1fr_1fr_auto]">
              <div className="flex items-center gap-3">
                <div className="grid h-12 w-16 shrink-0 place-items-center overflow-hidden rounded-lg bg-gray-100">
                  {v.images?.[0]?.url ? <img alt="" loading="lazy" className="size-full object-cover" src={v.images[0].url}/> : <Car size={20}/>}
                </div>
                <div><strong>{carName(v)}</strong><p className="capitalize text-gray-500">{v.year} · {v.listingType}</p></div>
              </div>
              <span className="font-medium">{priceLabel(v)}</span>
              <div><p className="mb-1 text-xs text-gray-500">Availability</p><Badge value={v.status}/></div>
              <div><p className="mb-1 text-xs text-gray-500">Approval</p><Badge value={v.approvalStatus}/></div>
              <span className="font-medium underline">Details</span>
            </div>
          </summary>
          <div className="mb-3 rounded-lg bg-gray-50 p-4 text-sm">
            {[v.location, v.color, v.fuel, v.transmission, "Added " + shortDate(v.createdAt)].filter(Boolean).join(" · ")}
            {isPublic(v) && <Link className="ml-3 font-semibold underline" to={"/car/" + v._id}>View listing</Link>}
          </div>
        </details>)}
      </div>
    </section>}
  </>;
}
