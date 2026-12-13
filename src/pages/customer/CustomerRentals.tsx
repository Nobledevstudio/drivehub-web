import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../services/api";
import { formatNaira } from "../../utils/carFilters";

interface Rental {
  _id: string;
  car?: { brand: string; model: string };
  startDate: string;
  endDate: string;
  user?: { name: string; email: string };
  note?: string;
  pickup?: string;
  insurance?: boolean;
  subtotal?: number;
  status: string;
}

export default function CustomerRentals({ dealer = false }: { dealer?: boolean }) {
  const [rows, setRows] = useState<Rental[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    api.get(dealer ? "/bookings/dealer" : "/bookings/user").then(res => setRows(dealer ? res.data.bookings : res.data.booking)).catch(() => setFailed(true));
  }, [dealer]);
  return <section className="mx-auto max-w-4xl space-y-4">
    <h1 className="font-heading text-2xl font-bold">{dealer ? "Booking requests" : "My Rentals"}</h1>
    {failed ? <p role="alert">Unable to load rentals.</p> : !rows ? "Loading…" : !rows.length ?
      (dealer ? "No booking requests yet." : <Link className="underline" to="/listings">Browse vehicles</Link>) :
      rows.map(row => <article key={row._id} className="space-y-2 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold">{row.car ? row.car.brand + " " + row.car.model : "Vehicle unavailable"}</h2>
        {dealer && row.user && <p>{row.user.name} · {row.user.email}</p>}
        {row.pickup && <p>Pickup · {row.pickup}</p>}
        {row.insurance && <p>Insurance quote requested</p>}
        {row.note && <p className="wrap-anywhere">{row.note}</p>}
        <p>{row.startDate?.slice(0, 10)} → {row.endDate?.slice(0, 10)}</p>
        {row.subtotal != null && <p>Rental subtotal · {formatNaira(row.subtotal)}</p>}
        <p className="text-sm capitalize">{row.status}</p>
        <p className="text-xs text-gray-500">Reference {row._id}</p>
      </article>)}
  </section>;
}
