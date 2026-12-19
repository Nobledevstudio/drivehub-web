import { useEffect, useRef, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import axios from "axios";
import { CalendarCheck, ClipboardList, Clock3, Flag, MessageSquare, RefreshCw, Search } from "lucide-react";
import toast from "react-hot-toast";
import { api } from "../services/api";
import { useSessionUser } from "../services/authServices";
import { useNow } from "../hooks/useNow";
import Button from "../components/ui/Button";
import StatCard from "../components/ui/StatCard";
import RequestCard, { type Decision, type RequestRow } from "../components/RequestCard";
import { CardGridSkeleton, FilterBarSkeleton, LoadingRegion, StatCardsSkeleton } from "../components/common/PageSkeletons";

const labels = {
  confirmed: "Confirm inspection", declined: "Decline inspection",
  completed: "Mark inspection complete", purchase: "Request purchase",
};
const introductions = {
  customer: "Track inspections, dealer messages and reports you’ve sent.",
  dealer: "Review inspection requests and respond to customer messages.",
  admin: "Monitor inspection progress and review reported listings.",
};
const field = "min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400";
type Selection = {row:RequestRow; action:Decision};

function Confirmation({selection,close,save}: {
  selection: Selection; close:()=>void; save:()=>Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  const {row,action} = selection;
  async function submit() {
    if (busy) return;
    setBusy(true);
    try { await save(); }
    catch (err) {
      setError((axios.isAxiosError(err) && err.response?.data?.message) || "Could not verify the update. Close and refresh before retrying.");
      setBusy(false);
    }
  }
  return <dialog ref={dialog} aria-labelledby="request-title" onCancel={e => {e.preventDefault(); if (!busy) close();}}
    className="m-auto w-[min(28rem,94vw)] space-y-4 rounded-2xl p-5 text-sm shadow-xl backdrop:bg-black/40 wrap-anywhere">
    <h2 id="request-title" className="font-heading text-xl font-bold">{labels[action]}?</h2>
    <div className="space-y-1 rounded-xl bg-gray-50 p-4">
      <p className="font-semibold">{row.car ? [row.car.year,row.car.brand,row.car.model].join(" ") : "Listing removed"}</p>
      <p>{action === "purchase" ? row.dealer?.name : row.user?.name}</p>
      {row.scheduledAt && <p>{new Date(row.scheduledAt).toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"})} · {row.location}</p>}
    </div>
    <p>{action === "purchase" ? "The dealer will propose a price for you to review. No payment will be taken." :
      action === "completed" ? "Only continue if the inspection took place. The customer can then request a purchase." :
      action === "declined" ? "The customer will see that this appointment was declined." :
      "The customer will see this appointment as confirmed."}</p>
    {error && <p role="alert" className="text-red-700">{error}</p>}
    <div className="flex flex-wrap justify-end gap-3">
      <Button size="sm" variant="neutral" disabled={busy} onClick={close}>{error ? "Close" : "Cancel"}</Button>
      {!error && <Button size="sm" disabled={busy} onClick={submit}>{busy ? "Saving…" : labels[action]}</Button>}
    </div>
  </dialog>;
}

export default function VehicleRequests() {
  const role = useSessionUser()?.role;
  const now = useNow();
  const {search,setSearch} = useOutletContext<{search:string;setSearch:(query:string)=>void}>();
  const [rows,setRows] = useState<RequestRow[]>([]);
  const [loading,setLoading] = useState(true);
  const [failed,setFailed] = useState(false);
  const [attempt,setAttempt] = useState(0);
  const [kind,setKind] = useState("");
  const [status,setStatus] = useState("");
  const [selection,setSelection] = useState<Selection>();

  useEffect(() => {
    const controller = new AbortController();
    api.get("/vehicle-requests",{signal:controller.signal,timeout:15000}).then(({data}) => {
      if (!Array.isArray(data.data)) throw new Error("Invalid requests response");
      if (!controller.signal.aborted) setRows(data.data);
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [attempt]);

  function refresh() {
    setLoading(true); setFailed(false); setAttempt(n => n+1);
  }
  async function save({row,action}:Selection) {
    if (action === "purchase") {
      const {data} = await api.post("/purchases",{carId:row.car?._id,inspectionId:row._id},{timeout:15000});
      setRows(list => list.map(item => item.kind === "inspection" && item.car?._id === row.car?._id ?
        {...item,purchaseStatus:"pending",purchaseId:data.purchase._id} : item));
      toast.success("Purchase requested. No payment was taken.");
    } else {
      await api.patch("/vehicle-requests/"+row._id,{status:action},{timeout:15000});
      setRows(list => list.map(item => item._id === row._id ? {...item,status:action} : item));
      toast.success("Inspection "+action+".");
    }
    setSelection(undefined);
  }
  if (!role) return null;
  const admin = role === "admin";
  const types = ["inspection", ...(admin ? [] : ["message"]), ...(role === "dealer" ? [] : ["report"])];
  const inspections = rows.filter(r => r.kind === "inspection");
  const cards = [
    {title:"All requests",value:rows.length,icon:ClipboardList,type:"",state:""},
    {title:"Pending inspections",value:inspections.filter(r=>r.status==="pending").length,icon:Clock3,type:"inspection",state:"pending"},
    {title:"Confirmed",value:inspections.filter(r=>r.status==="confirmed").length,icon:CalendarCheck,type:"inspection",state:"confirmed"},
    {title:admin?"Reports":"Messages",value:rows.filter(r=>r.kind===(admin?"report":"message")).length,
      icon:admin?Flag:MessageSquare,type:admin?"report":"message",state:""},
  ];
  function filter(type:string,state:string) {
    setKind(type); setStatus(state); setSearch("");
  }
  const words = search.trim().toLowerCase().split(/\s+/);
  const visible = rows.filter(r => {
    const text = [r._id,r.car?.brand,r.car?.model,r.car?.year,r.dealer?.name,
      role !== "customer" && r.user?.name,role !== "customer" && r.user?.email,r.phone,r.kind,
      r.kind === "inspection" ? r.status : "",r.location,r.method,r.notes].join(" ").toLowerCase();
    return (!kind || kind===r.kind) && (!status || (r.kind==="inspection" && r.status===status)) &&
      words.every(word => text.includes(word));
  });
  return <section className="space-y-5">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="font-heading text-2xl font-bold">{admin ? "Inspections and reports" : "Vehicle requests"}</h1>
        <p className="mt-1 text-sm text-gray-600">{introductions[role]}</p>
      </div>
      <Button size="sm" variant="neutral" disabled={loading} onClick={refresh}><RefreshCw size={16}/>Refresh</Button>
    </header>
    {loading ? <LoadingRegion label="Loading requests" className="space-y-5"><StatCardsSkeleton className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"/><FilterBarSkeleton fields={2}/><CardGridSkeleton count={4} media={false} className="grid gap-4 lg:grid-cols-2"/></LoadingRegion> : failed ? <div role="alert">Could not load requests. <Button size="sm" onClick={refresh}>Retry</Button></div> : <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(card => {
          const selected = !search && card.type===kind && card.state===status;
          return <button key={card.title} type="button" aria-pressed={selected} onClick={() => filter(card.type,card.state)}
            className={"cursor-pointer rounded-xl text-left focus-visible:ring-2 focus-visible:ring-amber-500 "+(selected?"[&>div]:border-amber-500":"")}>
            <StatCard title={card.title} value={card.value} icon={card.icon}/>
          </button>;
        })}
      </div>
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <label className="relative min-w-0 flex-[2_1_17rem]">
          <Search size={17} className="absolute left-3 top-3 text-gray-400"/>
          <input type="search" className={field+" w-full pl-10"} aria-label="Search requests" placeholder="Search requests…" value={search} onChange={e=>setSearch(e.target.value)}/>
        </label>
        <select aria-label="Request type" className={field+" flex-auto"} value={kind} onChange={e=>{setKind(e.target.value);setStatus("");}}>
          <option value="">All types</option>
          {types.map(t=><option key={t} value={t}>{t[0].toUpperCase()+t.slice(1)}s</option>)}
        </select>
        <select aria-label="Inspection status" className={field+" flex-auto disabled:bg-gray-100"} disabled={!!kind && kind!=="inspection"}
          value={status} onChange={e=>{setStatus(e.target.value);if(e.target.value)setKind("inspection");}}>
          <option value="">All statuses</option>
          {["pending","confirmed","declined","completed"].map(s=><option key={s} value={s}>{s[0].toUpperCase()+s.slice(1)}</option>)}
        </select>
      </div>
      <div className="flex items-center justify-between text-sm text-gray-600">
        <span role="status">Showing {visible.length} of {rows.length} requests</span>
        {(search || kind || status) && <Button size="compact" variant="neutral" onClick={()=>filter("","")}>Clear filters</Button>}
      </div>
      {!visible.length ? <div className="space-y-3 rounded-xl border border-gray-200 p-8 text-center">
        <p>{rows.length ? "No requests match your filters." : "No requests yet."}</p>
        {!rows.length && role === "customer" && <Link className="underline" to="/listings">Explore vehicles</Link>}
      </div> : <div className="grid items-start gap-4 xl:grid-cols-2">
        {visible.map(row=><RequestCard key={row._id} row={row} role={role} now={now} disabled={!!selection}
          decide={action=>setSelection({row,action})}/>)}
      </div>}
    </>}
    {selection && <Confirmation selection={selection} save={()=>save(selection)} close={()=>setSelection(undefined)}/>}
  </section>;
}
