import { rentalStage, rentalStages } from "../../utils/rental";
import { useNow } from "../../hooks/useNow";
import RentalHandover from "../../components/RentalHandover";
import { useEffect, useRef, useState } from "react";
import { Link, useOutletContext, useSearchParams } from "react-router-dom";
import { BadgeCheck, CalendarDays, Car, Clock3, CreditCard, Download, RefreshCw, X, XCircle } from "lucide-react";
import { getDealerRecords, type DealerRecord } from "../../services/dealerServices";
import { formatNaira } from "../../utils/carFilters";
import { rentalDate } from "../../components/admin/rentalList";
import { shortDate } from "../../components/admin/vehicleList";
import Button from "../../components/ui/Button";
import { buttonClasses } from "../../components/ui/buttonStyles";
import StatCard from "../../components/ui/StatCard";
import { FilterBarSkeleton, LoadingRegion, StatCardsSkeleton, TableSkeleton } from "../../components/common/PageSkeletons";

const field = "min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400";
const vehicleName = (r: DealerRecord) => r.car ? [r.car.brand,r.car.model].join(" ") : "Vehicle unavailable";
const payment = (r: DealerRecord) => r.status === "cancelled" && r.paymentStatus === "pending" ? "not due" : r.paymentStatus || "unknown";
const amount = (r: DealerRecord) => r.kind === "Booking" ? r.subtotal : r.acceptedAt && r.priceKobo ? r.priceKobo/100 : undefined;
const money = (amount?: number) => amount != null && Number.isFinite(amount) ? formatNaira(amount) : "Not recorded";

function Period({row}: {row: DealerRecord}) {
  if (!row.startDate || !row.endDate) return <>Dates unavailable</>;
  const days = (Date.parse(row.endDate) - Date.parse(row.startDate)) / 86400000;
  return <>{rentalDate(row.startDate)} – {rentalDate(row.endDate)}
    {days > 0 && <span className="block text-xs text-gray-500">{days} {days === 1 ? "day" : "days"}</span>}
  </>;
}

function Badge({value}: {value: string}) {
  const tone = value === "completed" ? "bg-green-100 text-green-800" : value === "approved" ? "bg-blue-100 text-blue-800" :
    value === "pending" ? "bg-amber-100 text-amber-900" : ["cancelled","overdue","awaiting return"].includes(value) ? "bg-red-100 text-red-800" : "bg-gray-100 text-gray-700";
  return <span className={"inline-block rounded-full px-3 py-1 text-xs font-medium capitalize " + tone}>{value || "Unknown"}</span>;
}

function exportRows(rows: DealerRecord[], payments: boolean) {
  const cells = [
    ["Reference","Type","Created","Vehicle","Customer","Start","End","Pickup","Subtotal or agreed price (NGN)","Status","Payment status"],
    ...rows.map(r => [r._id,r.kind,r.createdAt,vehicleName(r),r.user?.name,r.startDate?.slice(0,10),r.endDate?.slice(0,10),
      r.pickup,amount(r),rentalStage(r),r.paymentStatus]),
  ];
  const csv = cells.map(row => row.map(value => {
    const raw = String(value ?? "");
    const safe = /^\s*[=+@-]/.test(raw) ? "'" + raw : raw;
    return '"' + safe.replaceAll('"','""') + '"';
  }).join(",")).join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob(["\uFEFF",csv],{type:"text/csv;charset=utf-8"}));
  link.download = payments ? "drivehub-payments.csv" : "drivehub-bookings.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href),1000);
}

function RecordDetails({row, payments, close, refresh}: {refresh:()=>void; row: DealerRecord; payments:boolean; close:()=>void}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const booking = row.kind === "Booking";
  return <dialog ref={ref} aria-labelledby="record-title" onCancel={close}
    className="m-auto max-h-[90dvh] w-[min(34rem,94vw)] rounded-2xl p-5 text-sm shadow-xl backdrop:bg-black/40">
    <div className="space-y-4 wrap-anywhere">
      <header className="flex items-center justify-between gap-2">
        <h2 id="record-title" className="font-heading text-xl font-bold">{payments ? "Payment details" : "Booking details"}</h2>
        <Button size="compact" variant="neutral" aria-label="Close details" onClick={close}><X size={18}/></Button>
      </header>
      <div className="space-y-2 rounded-xl bg-gray-50 p-4">
        <p className="font-heading text-lg font-bold">{vehicleName(row)} {row.car?.year}</p>
        <p>{row.kind} · {shortDate(row.createdAt)}</p>
        <p className="select-all text-xs text-gray-600">Reference {row._id}</p>
      </div>
      <dl className="grid grid-cols-2 gap-4">
        <div><dt className="mb-1 text-gray-600">{row.kind} status</dt><dd><Badge value={rentalStage(row)}/></dd></div>
        <div><dt className="mb-1 text-gray-600">Payment</dt><dd><Badge value={payment(row)}/></dd></div>
        <div className="col-span-2"><dt className="text-gray-600">Customer</dt><dd>{row.user?.name || "Unavailable"}
          {row.user?.email && <a className="block underline" href={"mailto:"+row.user.email}>{row.user.email}</a>}</dd></div>
        {booking ? <>
          <div className="col-span-2"><dt className="text-gray-600">Rental period</dt><dd><Period row={row}/></dd></div>
          <div><dt className="text-gray-600">Pickup</dt><dd>{row.pickup || "Not recorded"}</dd></div>
          <div><dt className="text-gray-600">Insurance quote</dt><dd>{row.insurance == null ? "Not recorded" : row.insurance ? "Requested" : "Not requested"}</dd></div>
          <div><dt className="text-gray-600">Daily rate</dt><dd>{money(row.dailyRate)}</dd></div>
          <div><dt className="text-gray-600">Rental subtotal</dt><dd className="font-semibold">{money(row.subtotal)}</dd></div>
          {row.note && <div className="col-span-2"><dt className="text-gray-600">Customer note</dt><dd className="whitespace-pre-line">{row.note}</dd></div>}
        </> : <div className="col-span-2"><dt className="text-gray-600">Purchase amount</dt><dd>{money(amount(row))}</dd></div>}
      </dl>
      {booking && <RentalHandover row={row} refresh={payments ? undefined : refresh}/>}
      {!booking && <Link className={buttonClasses({size:"sm",fullWidth:true})} to={"/dealer/purchases?sale="+row._id}>View sale</Link>}
      {booking && <Link className={buttonClasses({size:"sm",fullWidth:true})}
        to={"/dealer/" + (payments ? "bookings" : "payments") + "?reference=" + encodeURIComponent(row._id)}>
        {payments ? "View booking" : "View payment"}
      </Link>}
    </div>
  </dialog>;
}

export default function DealerRecords({payments}: {payments:boolean}) {
  const {search,setSearch} = useOutletContext<{search:string;setSearch:(value:string)=>void}>();
  const [params,setParams] = useSearchParams();
  const reference = params.get("reference");
  const [rows,setRows] = useState<DealerRecord[]>();
  const [failed,setFailed] = useState(false);
  const [attempt,setAttempt] = useState(0);
  const [status,setStatus] = useState("");
  const [paid,setPaid] = useState("");
  const [kind,setKind] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    getDealerRecords(payments,controller.signal).then(result => {
      if (!controller.signal.aborted) setRows(result);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [attempt,payments]);

  function refresh() {
    setRows(undefined); setFailed(false); setAttempt(n => n+1);
  }
  const now = useNow();
  const query = search.trim().toLowerCase();
  const filtered = rows?.filter(r => (!kind || kind === r.kind) && (!status || status === r.status || status === rentalStage(r,now)) && (!paid || paid === payment(r)) &&
    [r._id,r.user?.name,r.user?.email,vehicleName(r),r.car?.year,r.pickup,r.kind].join(" ").toLowerCase().includes(query)) ?? [];
  const selected = rows?.find(r => r._id === reference);
  const close = () => setParams({}, {replace:true});
  const count = (key:string) => rows?.filter(r => (payments ? payment(r) : r.status) === key).length ?? 0;
  const headings = ["Vehicle","Customer",payments ? "Created" : "Rental period",payments ? "Amount" : "Subtotal","Status","Payment","Details"];

  return <section className="space-y-5">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="font-heading text-2xl font-bold">{payments ? "Payments" : "Booking requests"}</h1>
        <p className="mt-1 text-sm text-gray-500">{payments ? "Track payment status for rentals and purchases. Amounts show rental subtotals or agreed sale prices." : "Open a booking to confirm vehicle pickup or return."}</p>
      </div>
      <Button size="sm" variant="neutral" disabled={!rows && !failed} onClick={refresh}><RefreshCw size={16}/>Refresh</Button>
    </header>
    {failed ? <p role="alert">Could not load {payments ? "payments" : "bookings"}. <Button size="sm" onClick={refresh}>Retry</Button></p> :
      !rows ? <LoadingRegion label={payments ? "Loading payments" : "Loading bookings"} className="space-y-5"><StatCardsSkeleton className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"/><FilterBarSkeleton fields={2}/><TableSkeleton rows={6} columns={7} media/></LoadingRegion> : <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {payments ? <StatCard title="Transactions" value={rows.length} icon={CreditCard}/> :
          <StatCard title="Approved" value={count("approved")} icon={CalendarDays}/>}
        <StatCard title="Pending" value={count("pending")} icon={Clock3}/>
        <StatCard title="Completed" value={count("completed")} icon={BadgeCheck}/>
        <StatCard title={payments ? "Not due" : "Cancelled"} value={count(payments ? "not due" : "cancelled")} icon={XCircle}/>
      </div>
      <div className="flex flex-wrap gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <input className={field+" flex-[2_1_15rem]"} type="search" aria-label="Search records" placeholder="Customer, vehicle or reference…" value={search} onChange={e => setSearch(e.target.value)}/>
        {payments && <select className={field+" flex-auto"} aria-label="Transaction type" value={kind} onChange={e => setKind(e.target.value)}>
          <option value="">All types</option><option>Booking</option><option>Purchase</option>
        </select>}
        <select className={field+" flex-auto"} aria-label="Transaction status" value={status} onChange={e => setStatus(e.target.value)}>
          <option value="">All statuses</option><option value="pending">Pending</option><option value="approved">Approved</option>
          {rentalStages.map(s => <option key={s} value={s}>{s[0].toUpperCase()+s.slice(1)}</option>)}
          <option value="completed">Completed</option><option value="cancelled">Cancelled</option>
        </select>
        <select className={field+" flex-auto"} aria-label="Payment status" value={paid} onChange={e => setPaid(e.target.value)}>
          <option value="">All payments</option><option value="pending">Pending</option><option value="completed">Completed</option><option value="not due">Not due</option>
        </select>
        <Button size="sm" variant="neutral" disabled={!filtered.length} onClick={() => exportRows(filtered,payments)}><Download size={16}/>Export CSV</Button>
      </div>
      {(search || kind || status || paid) && <div className="flex items-center justify-between text-sm">
        <span role="status">{filtered.length} of {rows.length} records</span>
        <Button size="sm" variant="neutral" onClick={() => {setSearch("");setStatus("");setPaid("");setKind("");}}>Clear filters</Button>
      </div>}
      {reference && !selected && <p role="alert">Record unavailable. <Button variant="neutral" size="sm" onClick={close}>Dismiss</Button></p>}
      {!filtered.length ? <p className="rounded-xl border border-gray-200 p-8 text-center">
        {rows.length ? "No matching records." : payments ? "No payment records yet." : "No booking requests yet."}
      </p> : <table className="block w-full table-fixed text-left text-sm xl:table xl:rounded-xl xl:shadow-sm xl:ring-1 xl:ring-gray-200">
        <thead className="hidden bg-gray-50 text-gray-600 xl:table-header-group">
          <tr>{headings.map((label,i) => <th key={label} scope="col" style={{width:[19,18,17,12,12,12,10][i]+"%"}} className="px-2 py-4 font-semibold">{label}</th>)}</tr>
        </thead>
        <tbody className="grid gap-4 md:grid-cols-2 xl:table-row-group">
          {filtered.map(r => <tr key={r._id} className="grid min-w-0 grid-cols-2 items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm wrap-anywhere hover:bg-gray-50 xl:table-row xl:border-x-0 xl:shadow-none xl:[&>td]:px-2 xl:[&>td]:py-4">
            <td className="col-span-2">
              <div className="flex items-center gap-2">
                {r.car?.images?.[0]?.url ? <img loading="lazy" alt="" src={r.car.images[0].url} className="h-11 w-14 shrink-0 rounded-lg object-cover"/> : <Car size={22} className="shrink-0 text-gray-400"/>}
                <div><p className="font-semibold">{vehicleName(r)}</p>
                  <p className="text-xs text-gray-500">{payments ? r.kind : r.car?.year} · #{r._id.slice(-6)}</p>
                </div>
              </div>
            </td>
            <td className="col-span-2">{r.user?.name || "Customer unavailable"}<p className="text-xs text-gray-500">{r.user?.email}</p></td>
            <td><p className="text-xs text-gray-500 xl:hidden">{headings[2]}</p>{payments ? shortDate(r.createdAt) : <Period row={r}/>}</td>
            <td><p className="text-xs text-gray-500 xl:hidden">{headings[3]}</p>{money(amount(r))}</td>
            <td><p className="mb-1 text-xs text-gray-500 xl:hidden">Status</p><Badge value={rentalStage(r,now)}/></td>
            <td><p className="mb-1 text-xs text-gray-500 xl:hidden">Payment</p><Badge value={payment(r)}/></td>
            <td className="col-span-2"><Button variant="neutral" size="sm" className="w-full" aria-label={"View "+r.kind+" "+r._id} onClick={() => setParams({reference:r._id})}>View</Button></td>
          </tr>)}
        </tbody>
      </table>}
      {selected && <RecordDetails row={selected} payments={payments} close={close} refresh={refresh}/>}
    </>}
  </section>;
}
