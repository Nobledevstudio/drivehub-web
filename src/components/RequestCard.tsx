import { useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, Car, Clock3, Mail, MapPin, Phone } from "lucide-react";
import type { SessionUser } from "../services/authServices";
import { shortDate } from "./admin/vehicleList";
import Button from "./ui/Button";
import { buttonClasses } from "./ui/buttonStyles";

export interface RequestRow {
  _id: string;
  car: { _id: string; brand: string; model: string; year: number; images?: {url:string}[];
    status: string; approvalStatus: string; listingType: string } | null;
  dealer?: { name: string } | null;
  user?: { name: string; email: string } | null;
  scheduledAt?: string;
  location?: string;
  phone?: string;
  method?: string;
  notes?: string;
  createdAt: string;
  kind: "inspection" | "message" | "report";
  status: "pending" | "confirmed" | "declined" | "completed";
  purchaseStatus?: string;
  purchaseId?: string;
}

export type Decision = "confirmed" | "declined" | "completed" | "purchase";

const tones: Record<string,string> = {
  pending: "bg-amber-100 text-amber-900", confirmed: "bg-green-100 text-green-800",
  declined: "bg-red-50 text-red-700", completed: "bg-blue-50 text-blue-800",
};
const methods: Record<string,string> = {
  "on-site":"At the dealership", home:"Home inspection", virtual:"Virtual inspection",
  "third-party":"Third-party inspection centre", self:"Self inspection",
};
const clock = new Intl.DateTimeFormat("en-GB", {hour:"numeric",minute:"2-digit",hour12:true,timeZoneName:"short"});

interface Props {
  row: RequestRow;
  role: SessionUser["role"];
  now: number;
  disabled: boolean;
  decide: (decision: Decision) => void;
}

export default function RequestCard({row,role,now,disabled,decide}: Props) {
  const [broken,setBroken] = useState(false);
  const {car,kind,status} = row;
  const photo = car?.images?.[0]?.url;
  const title = car ? [car.year, car.brand, car.model].filter(Boolean).join(" ") : "Listing removed";
  const inspection = kind === "inspection";
  const scheduled = Date.parse(row.scheduledAt || "");
  const future = scheduled > now;
  const available = car?.approvalStatus === "approved" && car.status === "available" && car.listingType === "buy";
  const customer = role === "customer";
  const dealer = role === "dealer";
  const badge = inspection ? status : customer ? "Sent" : "Received";
  const email = row.user?.email;
  const phone = row.phone?.replace(/[^+\d]/g,"");
  const pending = inspection && status === "pending";
  const message = pending ? !future ? "The proposed appointment has passed." :
    !available ? "This listing is unavailable for confirmation." :
    customer ? "Waiting for the dealer to confirm." : dealer ? "Review the proposed date and location." : "Awaiting dealer confirmation."
    : inspection && status === "confirmed" && future && dealer ? "You can mark this complete after the appointment starts."
    : inspection && status === "declined" && customer ? "The dealer declined this request." : "";

  return <article className="min-w-0 space-y-4 rounded-2xl border border-gray-200 bg-white p-4 text-sm shadow-sm wrap-anywhere sm:p-5">
    <header className="flex flex-wrap items-start gap-3">
      <div className="grid h-16 w-24 shrink-0 place-items-center overflow-hidden rounded-xl bg-gray-100">
        {photo && !broken ? <img src={photo} loading="lazy" alt="" className="size-full object-cover" onError={() => setBroken(true)}/> :
          <Car className="text-gray-400" size={26}/>}
      </div>
      <div className="min-w-0 flex-1 basis-36">
        <p className="text-xs font-medium capitalize text-gray-500">{kind} · {shortDate(row.createdAt)}</p>
        <h2 className="font-heading text-lg font-bold">{car?.approvalStatus === "approved" ?
          <Link className="hover:underline" to={"/car/"+car._id}>{title}</Link> : title}</h2>
        {customer ? <p className="text-gray-600">{row.dealer?.name || "Dealer unavailable"}</p> :
          <p className="text-gray-600">{row.user?.name || "Customer unavailable"}{role === "admin" && row.dealer?.name && " · Dealer: "+row.dealer.name}</p>}
      </div>
      <span className={"rounded-full px-3 py-1 text-xs font-semibold capitalize "+(tones[badge] || "bg-gray-100 text-gray-700")}>{badge}</span>
    </header>
    {!customer && (email || row.phone) && <div className="flex flex-wrap gap-x-5 gap-y-2 text-gray-700">
      {email && <a href={"mailto:"+email} className="flex min-w-0 items-center gap-2 hover:underline"><Mail size={16} className="shrink-0"/>{email}</a>}
      {phone && <a href={"tel:"+phone} className="flex items-center gap-2 hover:underline"><Phone size={16}/>{row.phone}</a>}
    </div>}
    {inspection && <div className="grid gap-3 rounded-xl bg-gray-50 p-4 sm:grid-cols-2">
      <div className="flex gap-2"><CalendarDays size={18} className="shrink-0 text-amber-700"/><div>
        <p className="text-xs text-gray-500">Inspection date</p><p className="font-semibold">{shortDate(row.scheduledAt || "")}</p>
      </div></div>
      <div className="flex gap-2"><Clock3 size={18} className="shrink-0 text-amber-700"/><div>
        <p className="text-xs text-gray-500">Local time</p><p className="font-semibold">{Number.isFinite(scheduled) ? clock.format(scheduled) : "Unavailable"}</p>
      </div></div>
      <div className="flex gap-2 border-t border-gray-200 pt-3 sm:col-span-2"><MapPin size={18} className="shrink-0 text-amber-700"/>
        <div><p className="font-medium">{row.location || "Location unavailable"}</p>
          <p className="text-xs text-gray-600">{methods[row.method || ""] || row.method || "No inspection type specified"}</p></div>
      </div>
    </div>}
    {row.notes && <div><p className="mb-1 text-xs font-medium text-gray-500">{inspection ? "Notes" : kind === "message" ? "Message" : "Report details"}</p>
      <p className="whitespace-pre-line">{row.notes}</p></div>}
    {message && <p className="text-gray-600">{message}</p>}
    <footer className="flex flex-wrap items-center gap-2 border-t border-gray-100 pt-3">
      <span className="mr-auto select-all text-xs text-gray-500" title={row._id}>Ref #{row._id.slice(-8)}</span>
      {role === "admin" && car && <Link className={buttonClasses({size:"sm",variant:"neutral"})} to={"/admin/vehicles?vehicle="+car._id}>Review listing</Link>}
      {dealer && pending && <>
        <Button size="sm" variant="neutral" disabled={disabled} onClick={() => decide("declined")}>Decline</Button>
        <Button size="sm" disabled={disabled || !future || !available} onClick={() => decide("confirmed")}>Confirm</Button>
      </>}
      {dealer && inspection && status === "confirmed" &&
        <Button size="sm" disabled={disabled || !(scheduled <= now)} onClick={() => decide("completed")}>Mark inspection complete</Button>}
      {dealer && kind === "message" && email && <a className={buttonClasses({size:"sm"})} href={"mailto:"+email}>Reply by email</a>}
      {customer && inspection && status === "completed" && (row.purchaseStatus ?
        <Link to={row.purchaseId ? "/customer/purchases?sale="+row.purchaseId : "/customer/purchases"} className={buttonClasses({size:"sm"})}>View purchase</Link> :
        available ? <Button size="sm" disabled={disabled} onClick={() => decide("purchase")}>Request purchase</Button> :
          <p>Unavailable for purchase</p>)}
      {customer && inspection && status === "declined" && available &&
        <Link className={buttonClasses({size:"sm"})} to={"/car/"+car._id+"/inspection"}>Request another time</Link>}
      {customer && car?.approvalStatus === "approved" && !(inspection && (status === "completed" || status === "declined")) &&
        <Link className={buttonClasses({size:"sm",variant:"neutral"})} to={"/car/"+car._id}>View vehicle</Link>}
    </footer>
  </article>;
}
