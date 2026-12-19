import RentalHandover from "../RentalHandover";
import { rentalStage } from "../../utils/rental";
import { useEffect, useId, useRef, useState } from "react";
import { Car, CheckCircle, Eye, MoreVertical, X, XCircle } from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";
import { decideRental } from "../../services/adminServices";
import { formatNaira } from "../../utils/carFilters";
import Button from "../ui/Button";
import { days, rentalDate, vehicle, type Booking } from "./rentalList";

interface Props {
  bookings: Booking[];
  onChange: (booking: Booking) => void;
  refresh: () => void;
}

const tones: Record<string,string> = {
  overdue:"bg-red-100 text-red-800", "awaiting return":"bg-red-100 text-red-800",
  pending:"bg-amber-100 text-amber-900", approved:"bg-blue-100 text-blue-800",
  completed:"bg-green-100 text-green-800", cancelled:"bg-red-100 text-red-800",
};

function Badge({value}: {value: string}) {
  return <span className={"inline-block rounded-full px-3 py-1 text-xs font-medium capitalize " + (tones[value] ?? "bg-gray-100")}>{value || "Unknown"}</span>;
}

function Period({b}: {b: Booking}) {
  const length = days(b);
  return <div>
    <p className="font-medium"><span className="whitespace-nowrap">{rentalDate(b.startDate)}</span> → <span className="whitespace-nowrap">{rentalDate(b.endDate)}</span></p>
    <p className="mt-1 text-xs text-gray-500">{length > 0 ? length + (length === 1 ? " day" : " days") : "Check dates"}</p>
  </div>;
}

type Decision = "approve" | "reject";
type Selection = { b: Booking; initial?: Decision };

function approvalIssue(b: Booking) {
  const today = new Intl.DateTimeFormat("sv-SE",{timeZone:"Africa/Lagos"}).format(new Date());
  return !b.user || !b.car || !b.dealer ? "Customer, vehicle or dealer unavailable." :
    !(days(b) > 0) || b.startDate.slice(0,10) < today ? "Invalid or past rental dates." :
    b.car.approvalStatus !== "approved" || b.car.status !== "available" || b.car.listingType === "buy"
      ? "The vehicle is unavailable for rental." : "";
}

function canDecide(b: Booking) {
  return b.status === "pending" && b.paymentStatus === "pending";
}

function RentalActions({b, open}: {b: Booking; open: (selection: Selection) => void}) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLSpanElement>(null);
  const reason = canDecide(b) ? approvalIssue(b) : "";
  function choose(initial?: Decision) {
    panel.current?.hidePopover();
    trigger.current?.querySelector("button")?.focus({preventScroll:true});
    open({b, initial});
  }
  const item = "flex w-full items-center gap-3 px-4 py-3 text-left text-sm focus-visible:outline-amber-500";
  return <>
    <span ref={trigger} className="inline-flex">
      <Button variant="neutral" size="compact" className="min-h-10" aria-label={"Actions for booking " + b._id} popoverTarget={id}>
        <MoreVertical size={18}/>
      </Button>
    </span>
    <div id={id} ref={panel} popover="auto" data-rental-actions=""
      className="fixed inset-auto m-0 max-h-[90dvh] w-56 overflow-y-auto rounded-xl border border-gray-200 bg-white py-1 text-left shadow-lg"
      onToggle={event => {
        const menu = event.currentTarget;
        const anchor = trigger.current?.getBoundingClientRect();
        if (!anchor || !menu.matches(":popover-open")) return;
        menu.style.left = Math.max(8, anchor.right - menu.offsetWidth) + "px";
        menu.style.top = Math.max(8, anchor.bottom + menu.offsetHeight + 8 <= innerHeight
          ? anchor.bottom : anchor.top - menu.offsetHeight) + "px";
        menu.querySelector("button")?.focus({preventScroll:true});
      }}>
      <button type="button" className={item+" hover:bg-gray-50"} onClick={() => choose()}>
        <Eye size={16}/>View booking
      </button>
      {canDecide(b) && <>
        <button type="button" className={item+" text-green-700 hover:bg-green-50 disabled:cursor-not-allowed disabled:text-gray-500"}
          disabled={!!reason} aria-describedby={reason ? id+"-reason" : undefined} onClick={() => choose("approve")}>
          <CheckCircle size={16}/>Approve booking
        </button>
        {reason && <p id={id+"-reason"} className="px-4 pb-2 text-xs text-gray-600">{reason}</p>}
        <button type="button" className={item+" text-red-700 hover:bg-red-50"} onClick={() => choose("reject")}>
          <XCircle size={16}/>Reject booking
        </button>
      </>}
    </div>
  </>;
}

function RentalDialog({b,initial,close,onChange,refresh}: Pick<Props,"onChange"|"refresh"> & Selection & {close:()=>void}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [decision,setDecision] = useState<Decision | undefined>(initial);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const approving = decision === "approve";
  const reason = approvalIssue(b);
  async function confirm() {
    if (!decision || busy) return;
    setBusy(true);
    try {
      const updated = await decideRental(b._id,b.updatedAt,decision);
      onChange({...b,...updated});
      toast.success(approving ? "Booking approved." : "Booking rejected and marked cancelled.");
      close();
    } catch (err) {
      setError((axios.isAxiosError(err) && err.response?.data?.message) || "Could not verify the decision. Refresh before retrying.");
      setBusy(false);
    }
  }
  const details = [
    ["Customer",b.user?.name],["Email",b.user?.email],["Dealer",b.dealer?.name],["Dealer email",b.dealer?.email],
    ["Pickup",b.pickup],["Insurance",b.insurance == null ? null : b.insurance ? "Requested" : "Not requested"],
    ["Daily rate",b.dailyRate != null ? formatNaira(b.dailyRate) : null],
    ["Rental subtotal",b.subtotal != null ? formatNaira(b.subtotal) : null],
  ];
  return <dialog ref={ref} aria-labelledby="rental-title" onCancel={e => { e.preventDefault(); if (!busy) close(); }}
    className="m-auto max-h-[90dvh] w-[min(34rem,94vw)] rounded-2xl p-5 text-sm shadow-xl backdrop:bg-black/40">
    <div className="space-y-4 wrap-anywhere">
      <header className="flex items-center justify-between gap-2">
        <h2 id="rental-title" className="font-heading text-xl font-bold">{decision ? (approving ? "Approve booking?" : "Reject booking?") : "Booking details"}</h2>
        <Button size="compact" variant="neutral" disabled={busy} aria-label="Close booking" onClick={close}><X size={18}/></Button>
      </header>
      <p className="text-xs text-gray-500">Booking ID · {b._id}</p>
      <div className="space-y-2 rounded-xl bg-gray-50 p-4">
        <p className="font-heading text-lg font-bold">{vehicle(b)} {b.car?.year}</p>
        <Period b={b}/>
        <RentalHandover row={b}/>
    <div className="flex flex-wrap gap-3"><span>Booking <Badge value={rentalStage(b)}/></span><span>Payment <Badge value={b.paymentStatus}/></span></div>
      </div>
      <dl className="grid grid-cols-2 gap-3">{details.map(([title,value]) =>
        <div key={title}><dt className="text-xs text-gray-500">{title}</dt><dd className="font-medium">{value || "Unavailable"}</dd></div>)}</dl>
      {b.note && <p className="whitespace-pre-line rounded-lg bg-gray-50 p-3">{b.note}</p>}
      {error ? <div role="alert" className="space-y-3 text-red-700"><p>{error}</p><Button size="sm" variant="neutral" onClick={refresh}>Refresh rentals</Button></div> :
        decision ? <>
          <p role="status" className="rounded-lg bg-amber-50 p-3">{approving ? "Approve these dates for this customer? Payment will remain pending." :
            "This will mark the booking as cancelled and release these dates. This action cannot be undone here."}</p>
          <div className="flex flex-wrap justify-end gap-3">
            <Button variant="neutral" size="sm" disabled={busy} onClick={() => setDecision(undefined)}>Back</Button>
            <Button key={decision} size="sm" disabled={busy} variant={approving ? "primary" : "neutral"} className={approving ? "" : "text-red-700"} onClick={confirm}>
              {busy ? "Saving…" : approving ? "Confirm approval" : "Confirm rejection"}
            </Button>
          </div>
        </> : canDecide(b) && <>
          {reason && <p className="text-amber-900">Approval unavailable. {reason}</p>}
          <div className="flex flex-wrap justify-end gap-3">
            <Button size="sm" variant="neutral" className="text-red-700" onClick={() => setDecision("reject")}>Reject booking</Button>
            <Button size="sm" disabled={!!reason} onClick={() => setDecision("approve")}>Approve booking</Button>
          </div>
        </>}
    </div>
  </dialog>;
}

export default function BookingsTable({bookings,onChange,refresh}: Props) {
  const [selected,setSelected] = useState<Selection>();
  useEffect(() => {
    function dismiss(event: Event) {
      const menu = document.querySelector<HTMLElement>("[data-rental-actions]:popover-open");
      if (event.target !== menu) menu?.hidePopover();
    }
    document.addEventListener("scroll", dismiss, true);
    window.addEventListener("resize", dismiss);
    return () => {
      document.removeEventListener("scroll", dismiss, true);
      window.removeEventListener("resize", dismiss);
    };
  }, []);
  const columns = ["Customer","Vehicle","Rental period","Status","Payment","Actions"];
  return <>
    <table className="block w-full table-fixed text-left text-sm xl:table xl:overflow-hidden xl:rounded-xl xl:shadow-sm xl:ring-1 xl:ring-gray-200">
      <caption className="sr-only">Vehicle rental bookings</caption>
      <thead className="hidden bg-gray-50 text-gray-600 xl:table-header-group"><tr>
        {columns.map((title,i) => <th key={title} scope="col" className="px-3 py-4 font-semibold" style={{width:[23,23,21,12,13,8][i]+"%"}}>{title}</th>)}
      </tr></thead>
      <tbody className="grid gap-4 md:grid-cols-2 xl:table-row-group">
        {bookings.map(b => <tr key={b._id} className="relative grid min-w-0 grid-cols-2 items-center gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm wrap-anywhere hover:bg-gray-50 xl:table-row xl:border-x-0 xl:shadow-none xl:[&>td]:px-3 xl:[&>td]:py-4">
          <td className="col-span-2 pr-12">
            <p className="font-semibold">{b.user?.name || "Customer unavailable"}</p>
            <p className="text-xs text-gray-600">{b.user?.email}</p>
            <p className="mt-1 text-xs text-gray-500">#{b._id.slice(-8)}</p>
          </td>
          <td className="col-span-2">
            <div className="flex items-center gap-2">
              {b.car?.images?.[0]?.url ? <img loading="lazy" alt="" src={b.car.images[0].url} className="h-11 w-14 shrink-0 rounded-lg object-cover"/> : <Car size={22} className="shrink-0 text-gray-400"/>}
              <div><p className="font-semibold">{vehicle(b)}</p><p className="text-xs text-gray-500">{[b.car?.year,b.car?.type].filter(Boolean).join(" · ")}</p></div>
            </div>
          </td>
          <td className="col-span-2"><Period b={b}/></td>
          <td><p className="mb-1 text-xs text-gray-500 xl:hidden">Status</p><Badge value={rentalStage(b)}/></td>
          <td><p className="mb-1 text-xs text-gray-500 xl:hidden">Payment</p><Badge value={b.paymentStatus}/></td>
          <td className="absolute right-2 top-2 text-center xl:static">
            <RentalActions b={b} open={setSelected}/>
          </td>
        </tr>)}
      </tbody>
    </table>
    {selected && <RentalDialog {...selected} onChange={onChange} close={() => setSelected(undefined)} refresh={refresh}/>}
  </>;
}
