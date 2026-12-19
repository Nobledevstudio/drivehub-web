import { rentalStage, rentalStages } from "../../utils/rental";
import { useNow } from "../../hooks/useNow";
import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { BadgeCheck, Car, Clock3, Download, RefreshCw, XCircle } from "lucide-react";
import { getAdminBookings } from "../../services/adminServices";
import BookingsTable from "../../components/admin/BookingsTable";
import { exportRentals, vehicle, type Booking } from "../../components/admin/rentalList";
import StatCard from "../../components/ui/StatCard";
import Button from "../../components/ui/Button";
import { LoadingRegion, TableSkeleton } from "../../components/common/PageSkeletons";

const statuses = [
  ["approved", "Approved", Car], ["completed", "Completed", BadgeCheck],
  ["pending", "Pending", Clock3], ["cancelled", "Cancelled", XCircle],
] as const;
const field = "min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-200";

export default function Rentals() {
  const {search, setSearch} = useOutletContext<{search:string; setSearch:(s:string) => void}>();
  const [rows, setRows] = useState<Booking[]>([]);
  const [status,setStatus] = useState("");
  const [type,setType] = useState("");
  const [payment,setPayment] = useState("");
  const [loading,setLoading] = useState(true);
  const [failed,setFailed] = useState(false);
  const [attempt,setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getAdminBookings(controller.signal).then(result => {
      if (!controller.signal.aborted) setRows(result);
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [attempt]);

  function refresh() {
    setLoading(true);
    setFailed(false);
    setAttempt(n => n + 1);
  }
  const now = useNow();
  const types = [...new Set(rows.map(b => b.car?.type).filter((v): v is string => !!v))].sort();
  const query = search.trim().toLowerCase();
  const filtered = rows.filter(b => (!status || status === b.status || status === rentalStage(b,now)) && (!type || type === b.car?.type)
    && (!payment || payment === b.paymentStatus) &&
    [b._id,b.user?.name,b.user?.email,b.dealer?.name,vehicle(b),b.car?._id,b.car?.year,b.pickup]
      .join(" ").toLowerCase().includes(query));
  const active = status || type || payment || search;
  function clear() {
    setStatus(""); setType(""); setPayment(""); setSearch("");
  }

  return <div className="space-y-5">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="font-heading text-2xl font-bold">Rentals</h1>
        <p className="mt-1 text-sm text-gray-500">Review booking requests and track vehicle rentals.</p>
      </div>
      <div className="flex items-center gap-3 text-sm">
        <Link className="text-gray-600 hover:underline" to="/admin/dashboard">Dashboard</Link> › Rentals
        <Button size="sm" variant="neutral" disabled={loading} onClick={refresh}><RefreshCw size={16}/>Refresh</Button>
      </div>
    </header>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {statuses.map(([key,label,icon]) => <StatCard key={key} title={label+" Bookings"} icon={icon}
        value={loading || failed ? "—" : rows.filter(b => b.status === key).length}/>)}
    </div>
    <div className="flex flex-wrap gap-3 rounded-xl border border-gray-200 p-4 shadow-sm">
      <input type="search" aria-label="Search rentals" placeholder="Search customer, dealer, vehicle or ID…" className={field+" flex-[2_1_18rem]"} value={search} onChange={e => setSearch(e.target.value)}/>
      <select aria-label="Booking status" className={field+" flex-auto"} value={status} onChange={e => setStatus(e.target.value)}>
        <option value="">All statuses</option>{rentalStages.map(s => <option key={s} value={s}>{s[0].toUpperCase()+s.slice(1)}</option>)}{statuses.map(([key,label]) => <option key={key} value={key}>{label}</option>)}
      </select>
      <select aria-label="Vehicle type" className={field+" flex-auto"} value={type} onChange={e => setType(e.target.value)}>
        <option value="">All vehicle types</option>{types.map(t => <option key={t}>{t}</option>)}
      </select>
      <select aria-label="Payment status" className={field+" flex-auto"} value={payment} onChange={e => setPayment(e.target.value)}>
        <option value="">All payments</option><option value="pending">Pending</option><option value="completed">Completed</option>
      </select>
      <Button variant="neutral" size="sm" disabled={loading || failed || !filtered.length} onClick={() => exportRentals(filtered)}><Download size={16}/>Export CSV</Button>
    </div>
    {loading ? <LoadingRegion label="Loading rentals"><TableSkeleton rows={6} columns={6} media/></LoadingRegion> : failed ? <p role="alert">Could not load rentals. <Button size="sm" onClick={refresh}>Retry</Button></p> : <>
      {active && <div className="flex items-center justify-between text-sm"><span role="status">{filtered.length} of {rows.length} bookings</span>
        <Button variant="neutral" size="sm" onClick={clear}>Clear filters</Button></div>}
      {!filtered.length ? <p className="rounded-xl border border-gray-200 p-8 text-center">{rows.length ? "No matching rentals." : "No bookings yet."}</p> :
        <BookingsTable bookings={filtered} refresh={refresh} onChange={updated =>
          setRows(list => list.map(b => b._id === updated._id ? updated : b))}/>}
    </>}
  </div>;
}
