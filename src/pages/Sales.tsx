import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useOutletContext, useSearchParams } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import { BadgeCheck, Car, Clock3, CreditCard, RefreshCw, ShoppingBag } from "lucide-react";
import { useSessionUser } from "../services/authServices";
import { actions, loadSales, options, price, stages, title, updateSale, type Action, type Role, type Sale } from "../services/sales";
import { verifyPurchasePayment } from "../services/paymentServices";
import Button from "../components/ui/Button";
import StatCard from "../components/ui/StatCard";
import { shortDate } from "../components/admin/vehicleList";
import { CardGridSkeleton, FilterBarSkeleton, LoadingRegion, StatCardsSkeleton } from "../components/common/PageSkeletons";

const field = "min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400";
const titles = {customer:"My Purchases",dealer:"Sales",admin:"Purchases"};
const historyLabels:Record<string,string> = {
  requested:"Purchase requested",offer:"Dealer proposed price",accept:"Customer accepted price",
  online:"Checkout started",paystack:"Paystack verified payment",offline:"Offline reference submitted",
  receipt:"Dealer confirmed receipt",verify:"Admin verified payment",dispute:"Dealer requested correction",
  return:"Admin requested correction",handover:"Dealer recorded handover",collect:"Customer confirmed collection",
  decline:"Dealer declined",cancel:"Customer cancelled",withdraw:"Dealer withdrew offer",
};
const label = (row:Sale,action:Action) => action==="online" && row.stage==="checkout" ? "Resume checkout" : actions[action][0];

function Decision({row,action,close,refresh}:{row:Sale;action:Action;close:()=>void;refresh:()=>void}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  useEffect(()=>{
    const node = dialog.current!;
    node.showModal();
    return ()=>node.close();
  },[]);
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const value = String(new FormData(event.currentTarget).get("value") || "");
    setBusy(true);
    setError("");
    try {
      if (action === "check") {
        const result = await verifyPurchasePayment(row.paymentReference!);
        if (result.result !== "paid") throw new Error(result.message);
      } else await updateSale(row,action,value);
      if (action !== "online") {
        toast.success("Purchase updated.");
        close();
        refresh();
      }
    } catch (err) {
      setBusy(false);
      setError(axios.isAxiosError(err) ? err.response?.data?.message || "Refresh the purchase before retrying." :
        err instanceof Error ? err.message : "Unable to update purchase.");
    }
  }
  return <dialog ref={dialog} aria-labelledby="sale-action" onCancel={e=>{e.preventDefault();if(!busy)close();}}
    className="m-auto max-h-[92dvh] w-[min(28rem,94vw)] rounded-2xl p-5 shadow-xl backdrop:bg-black/40">
    <form className="space-y-4 text-sm wrap-anywhere" onSubmit={submit}>
      <h2 id="sale-action" className="font-heading text-xl font-bold">{label(row,action)}</h2>
      <div className="space-y-1 rounded-xl bg-gray-50 p-4">
        <p className="font-semibold">{title(row)}</p>
        {row.priceKobo != null && <strong className="font-heading text-lg">{price(row)}</strong>}
        {row.paymentReference && <p>Reference · {row.paymentReference}</p>}
      </div>
      <p>{actions[action][1]}</p>
      {action==="offer" && <label className="block font-medium">Selling price (₦)
        <input required name="value" inputMode="decimal" className={field+" mt-2 w-full"} placeholder="Enter amount without commas"/>
      </label>}
      {action==="offline" && <label className="block font-medium">Transfer or receipt reference
        <input required name="value" minLength={4} maxLength={80} className={field+" mt-2 w-full"}/>
      </label>}
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        <Button size="sm" variant="neutral" disabled={busy} onClick={close}>Back</Button>
        <Button size="sm" type="submit" disabled={busy}>{busy?"Processing…":label(row,action)}</Button>
      </div>
    </form>
  </dialog>;
}

function SaleCard({row,role,focus,choose}:{row:Sale;role:Role;focus:boolean;choose:(action:Action)=>void}) {
  const [broken,setBroken] = useState(false);
  const photo = row.vehicle?.images?.[0] || row.car?.images?.[0]?.url;
  const stage = row.stage || "legacy";
  const verified = !!row.paidAt && row.paymentStatus==="completed";
  const contacts = [role!=="customer" && row.user,role!=="dealer" && row.dealer];
  const last = row.history?.at(-1);
  return <article className="min-w-0 space-y-4 rounded-2xl border border-gray-200 bg-white p-5 text-sm shadow-sm wrap-anywhere">
    <div className="flex flex-wrap items-center gap-3">
      <div className="grid h-16 w-24 place-items-center overflow-hidden rounded-xl bg-gray-100">
        {photo && !broken ? <img src={photo} onError={()=>setBroken(true)} alt="" loading="lazy" className="size-full object-cover"/> : <Car className="text-gray-400"/>}
      </div>
      <div className="min-w-0 flex-1 basis-40">
        <p className="text-xs text-gray-500">{shortDate(row.createdAt)} · #{row._id.slice(-8)}</p>
        <h2 className="font-heading text-lg font-bold">{title(row)}</h2>
        <span className={"inline-block rounded-full px-3 py-1 text-xs font-semibold "+(stage==="cancelled"?"bg-red-50 text-red-700":verified?"bg-green-100 text-green-800":"bg-amber-100 text-amber-900")}>{stages[stage]}</span>
      </div>
    </div>
    <div className="grid gap-3 rounded-xl bg-gray-50 p-4 sm:grid-cols-2">
      <div><p className="text-xs text-gray-500">{row.acceptedAt?"Agreed price":"Proposed price"}</p>
        <p className="font-heading text-lg font-bold">{row.priceKobo ? price(row) : stage==="requested" ? "Awaiting offer" : "Not recorded"}</p>
      </div>
      <div><p className="text-xs text-gray-500">Payment</p><p className="font-semibold">
        {stage==="legacy"?"Legacy · "+row.paymentStatus:verified?"Verified":stage==="cancelled"?"Not due":row.acceptedAt?"Pending":"Awaiting agreement"}
        {row.paymentMethod && " · "+(row.paymentMethod==="online"?"Paystack":"Offline")}</p></div>
      {row.paymentReference && <p className="select-all sm:col-span-2">Payment reference · {row.paymentReference}</p>}
      {row.soldAt && <p className="font-semibold text-green-800">Sold on {shortDate(row.soldAt)}</p>}
    </div>
    {contacts.map((person,i)=>person && <p key={i}><span className="font-medium">{i===0?"Buyer":"Dealer"} · {person.name}</span>
      {person.email && <a className="ml-2 underline" href={"mailto:"+person.email}>{person.email}</a>}</p>)}
    {stage==="reserved" && role==="customer" && last?.action==="accept" && <p>Choose Paystack or arrange direct payment with the dealer. Verify the recipient before transferring funds.</p>}
    {stage==="reserved" && (last?.action==="return" || last?.action==="dispute") &&
      <p role="status" className="rounded-lg bg-amber-50 p-3">Payment reference returned for correction. Check the original transfer with the dealer before submitting another reference. Do not pay twice.</p>}
    {stage==="legacy" && <p>Historical record · {row.status}. {options(row,role).length ? "You can cancel this unpaid request and submit a new one from your completed inspection." : "Contact an administrator before proceeding."}</p>}
    <details open={focus} className="border-t border-gray-100 pt-3">
      <summary className="cursor-pointer font-semibold">Sale history</summary>
      <p className="mt-2 select-all">Purchase · {row._id}</p>
      {row.inspection && <p className="select-all">Inspection · {row.inspection}</p>}
      <ol className="mt-3 space-y-2 border-l-2 border-amber-300 pl-3">
        {row.history?.map((item,i)=><li key={i}>{historyLabels[item.action] || item.action}
          <p className="text-xs text-gray-500">{new Date(item.at).toLocaleString()}{item.reference && " · "+item.reference}</p>
        </li>)}
      </ol>
    </details>
    <div className="flex flex-wrap gap-2">
      {options(row,role).map((action,i)=><Button size="sm" key={action} variant={i===0?"primary":"neutral"} onClick={()=>choose(action)}>{label(row,action)}</Button>)}
    </div>
  </article>;
}

export default function Sales({payments=false}:{payments?:boolean}) {
  const role = useSessionUser()?.role;
  const [params,setParams] = useSearchParams();
  const focus = params.get("sale");
  const {search,setSearch} = useOutletContext<{search:string;setSearch:(s:string)=>void}>();
  const [rows,setRows] = useState<Sale[]>();
  const [failed,setFailed] = useState(false);
  const [attempt,setAttempt] = useState(0);
  const [filter,setFilter] = useState("");
  const [decision,setDecision] = useState<{row:Sale;action:Action}>();
  useEffect(()=>{
    if (!role) return;
    const controller = new AbortController();
    loadSales(role,controller.signal).then(list=>{
      if (!controller.signal.aborted) setRows(list);
    }).catch(()=>{if (!controller.signal.aborted) setFailed(true);});
    return ()=>controller.abort();
  },[role,attempt]);
  function refresh() {setRows(undefined);setFailed(false);setAttempt(n=>n+1);}
  function clear() {setParams({}, {replace:true});setFilter("");setSearch("");}
  if (!role) return null;
  const records = rows?.filter(row=>!payments || row.acceptedAt || row.paymentMethod || !row.stage) || [];
  const matches = records.filter(row=>{
    if (focus) return row._id===focus;
    const text = [row._id,row.inspection,title(row),row.dealer?.name,row.user?.name,row.paymentReference,row.paymentMethod].join(" ").toLowerCase();
    return (!filter || filter===(row.stage||"legacy")) && text.includes(search.trim().toLowerCase());
  });
  return <section className="space-y-5">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="font-heading text-2xl font-bold">{payments?"Purchase payments":titles[role]}</h1>
        <p className="mt-1 text-sm text-gray-600">{payments?"Review vehicle purchase payments and settlement references.":"Track inspected vehicles from price proposal to handover."}</p>
      </div>
      <Button variant="neutral" size="sm" disabled={!rows&&!failed} onClick={refresh}><RefreshCw size={16}/>Refresh</Button>
    </header>
    {payments && <Link className="inline-block text-sm font-medium underline" to={"/"+role+"/rentals"}>View rental payments</Link>}
    {failed ? <div role="alert">Could not load purchases. <Button size="sm" onClick={refresh}>Retry</Button></div> :
      !rows ? <LoadingRegion label="Loading records" className="space-y-5"><StatCardsSkeleton className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"/><FilterBarSkeleton fields={1}/><CardGridSkeleton count={4} media={false} className="grid gap-4 lg:grid-cols-2"/></LoadingRegion> : <>
        {!focus && <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard title="Total" value={records.length} icon={ShoppingBag}/>
          <StatCard title="Needs your attention" value={records.filter(row=>options(row,role).some(a=>!["cancel","withdraw"].includes(a))).length} icon={Clock3}/>
          <StatCard title="Payment verified" value={records.filter(r=>r.paidAt).length} icon={CreditCard}/>
          <StatCard title="Sold" value={records.filter(r=>r.stage==="sold").length} icon={BadgeCheck}/>
        </div>}
        {focus ? <Button variant="neutral" size="sm" onClick={clear}>View all records</Button> :
          <div className="flex flex-wrap gap-3 rounded-xl border border-gray-200 p-4 shadow-sm">
            <input type="search" aria-label="Search sales" className={field+" flex-[2_1_16rem]"} value={search} onChange={e=>setSearch(e.target.value)} placeholder="Vehicle, name or reference…"/>
            <select aria-label="Sale stage" className={field+" flex-auto"} value={filter} onChange={e=>setFilter(e.target.value)}>
              <option value="">All stages</option>{Object.entries(stages).map(([key,value])=><option key={key} value={key}>{value}</option>)}
            </select>
            {(search||filter) && <Button size="sm" variant="neutral" onClick={clear}>Clear filters</Button>}
          </div>}
        {!matches.length ? <div className="rounded-xl border border-gray-200 p-8 text-center">
          {focus?"Record unavailable.":records.length?"No matching records.":"No records yet."}
          {role==="customer" && !records.length && <Link className="ml-2 underline" to="/customer/inspections">View inspections</Link>}
        </div> : <div className={focus?"max-w-2xl":"grid items-start gap-4 xl:grid-cols-2"}>
          {matches.map(row=><SaleCard key={row._id} row={row} role={role} focus={!!focus} choose={action=>setDecision({row,action})}/>)}
        </div>}
      </>}
    {decision && <Decision {...decision} close={()=>setDecision(undefined)} refresh={refresh}/>}
  </section>;
}
