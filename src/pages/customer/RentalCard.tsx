import { useState } from "react";
import RentalHandover from "../../components/RentalHandover";
import { rentalStage } from "../../utils/rental";
import { Link } from "react-router-dom";
import { ArrowRight, Car, ChevronDown, MapPin } from "lucide-react";
import type { Activity } from "../../hooks/useCustomerRows";
import type { CarItem } from "../../data/carData";
import { rentalDate } from "../../components/admin/rentalList";
import { buttonClasses } from "../../components/ui/buttonStyles";
import { formatNaira } from "../../utils/carFilters";
import BookingPayment from "../../components/BookingPayment";
import { useNow } from "../../hooks/useNow";
import { isPaymentWindowClosed } from "../../utils/bookingPayment";

export interface Rental extends Activity {
  returnConflict?: boolean;
  pickedUpAt?: string;
  returnedAt?: string;
  car: Pick<CarItem, "brand" | "model" | "images" | "year"> | null;
  dealer?: {name: string; email: string} | null;
  endDate?: string;
  pickup?: string;
  note?: string;
  insurance?: boolean;
  dailyRate?: number;
  subtotal?: number;
  paymentStatus?: string;
  paymentDueAt?: string;
  refundDue?: boolean;
  refundedAt?: string;
}

const tones: Record<string,string> = {
  overdue: "bg-red-100 text-red-900", "awaiting return": "bg-red-100 text-red-900",
  approved: "bg-green-100 text-green-800", confirmed: "bg-green-100 text-green-800", pending: "bg-amber-100 text-amber-900",
  cancelled: "bg-red-50 text-red-700", completed: "bg-blue-50 text-blue-800",
};

export default function RentalCard({rental: r, preview = false, expanded = false}: {
  rental: Rental; preview?: boolean; expanded?: boolean;
}) {
  const [broken, setBroken] = useState(false);
  const photo = r.car?.images?.[0]?.url;
  const duration = (Date.parse(r.endDate || "") - Date.parse(r.startDate || "")) / 86400000;
  const paid = r.paymentStatus === "completed";
  const now = useNow();
  const windowClosed = isPaymentWindowClosed(r, now);
  const payment = r.refundDue ? "Refund review" : r.refundedAt ? "Refunded" : paid ? "Paid" : windowClosed ? "Window closed" :
    r.status === "cancelled" ? "Not due" : r.status === "approved" ? "Due" :
    r.paymentStatus === "pending" ? "After approval" : "Unknown";
  const label = rentalStage(r,now);
  return <article className="min-w-0 space-y-4 rounded-2xl border border-gray-200 bg-white p-4 text-sm shadow-sm wrap-anywhere sm:p-5">
    <header className="flex flex-wrap items-center gap-3">
      <div className="grid h-16 w-24 shrink-0 place-items-center overflow-hidden rounded-xl bg-gray-100 sm:h-20 sm:w-32">
        {photo && !broken ? <img alt="" className="size-full object-cover" src={photo} loading="lazy" onError={() => setBroken(true)}/> :
          <Car size={30} className="text-gray-400"/>}
      </div>
      <div className="min-w-0 flex-1 basis-32">
        <span className={"inline-block rounded-full px-3 py-1 text-xs font-medium capitalize " + (tones[label] || tones[r.status] || "bg-gray-100")}>{label}</span>
        <h3 className="mt-1 font-heading text-lg font-bold">{r.car ? [r.car.brand,r.car.model,r.car.year].join(" ") : "Vehicle unavailable"}</h3>
        {r.dealer?.name && <p className="text-gray-600">{r.dealer.name}</p>}
      </div>
    </header>
    <div className="rounded-xl bg-gray-50 p-3">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <div><p className="text-xs text-gray-500">Pickup date</p><strong>{rentalDate(r.startDate || "")}</strong></div>
        <div className="text-center text-xs text-gray-600">
          <ArrowRight className="mx-auto text-amber-600" size={18}/>
          {duration > 0 && <span>{duration} {duration === 1 ? "day" : "days"}</span>}
        </div>
        <div className="text-right"><p className="text-xs text-gray-500">Return date</p><strong>{rentalDate(r.endDate || "")}</strong></div>
      </div>
      <p className="mt-3 flex items-center gap-2 border-t border-gray-200 pt-3">
        <MapPin size={16} className="shrink-0 text-amber-700"/>{r.pickup || "Pickup location unavailable"}
      </p>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div><p className="text-xs text-gray-500">Rental subtotal</p>
        <strong className="font-heading text-lg">{r.subtotal != null ? formatNaira(r.subtotal) : "Not recorded"}</strong>
      </div>
      <div className="text-right"><p className="text-xs text-gray-500">Payment</p>
        <span className={paid ? "font-semibold text-green-700" : "font-medium text-gray-700"}>{payment}</span>
      </div>
    </div>
    <RentalHandover row={r}/>
    <BookingPayment booking={r}/>
    {r.refundDue && <p role="status" className="rounded-xl bg-blue-50 p-3 text-blue-900">
      This payment is under review. <Link className="underline" to="/customer/payments">Track refund status</Link>
    </p>}
    {preview ? <Link className={buttonClasses({size:"sm",fullWidth:true})} to={"/customer/rentals?booking="+r._id}>
      View booking <ArrowRight size={16}/>
    </Link> : <details open={expanded} className="group border-t border-gray-100 pt-2">
      <summary className="flex cursor-pointer list-none items-center justify-between rounded-lg py-3 font-semibold focus-visible:ring-2 focus-visible:ring-amber-500">
        Booking details <ChevronDown size={18} className="transition-transform group-open:rotate-180"/>
      </summary>
      <dl className="space-y-3">
        {r.dailyRate != null && <div><dt className="text-xs text-gray-500">Daily rate</dt><dd>{formatNaira(r.dailyRate)}</dd></div>}
        {r.insurance && <div><dt className="text-xs text-gray-500">Insurance</dt><dd>Quote requested</dd></div>}
        {r.note && <div><dt className="text-xs text-gray-500">Your note</dt><dd className="whitespace-pre-line">{r.note}</dd></div>}
        <div><dt className="text-xs text-gray-500">Booking reference</dt><dd className="select-all">{r._id}</dd></div>
        {r.dealer?.email && <div><dt className="text-xs text-gray-500">Contact dealer</dt><dd><a className="underline" href={"mailto:"+r.dealer.email}>{r.dealer.email}</a></dd></div>}
      </dl>
    </details>}
  </article>;
}
