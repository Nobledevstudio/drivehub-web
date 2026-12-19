import { rentalStage, rentalStages } from "../../utils/rental";
import { useNow } from "../../hooks/useNow";
import { useState } from "react";
import { Link, useOutletContext, useSearchParams } from "react-router-dom";
import { ArrowLeft, CalendarDays } from "lucide-react";
import Button from "../../components/ui/Button";
import { buttonClasses } from "../../components/ui/buttonStyles";
import { useCustomerRows } from "../../hooks/useCustomerRows";
import RentalCard, { type Rental } from "./RentalCard";
import { CardGridSkeleton, LoadingRegion } from "../../components/common/PageSkeletons";

export default function CustomerRentals() {
  const {rows,failed,retry} = useCustomerRows<Rental>("/bookings/user","booking");
  const {search,setSearch} = useOutletContext<{search:string;setSearch:(value:string)=>void}>();
  const [params,setParams] = useSearchParams();
  const booking = params.get("booking");
  const [status,setStatus] = useState("");
  const now = useNow();
  const query = search.trim().toLowerCase();
  const matches = rows?.filter(r => booking ? r._id === booking :
    (!status || status === r.status || status === rentalStage(r,now)) && [r.car?.brand,r.car?.model,r.car?.year,r.pickup,r.dealer?.name,r._id,r.status]
      .join(" ").toLowerCase().includes(query))
    .sort((a,b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  function clear() {
    setSearch(""); setStatus(""); setParams({}, {replace:true});
  }
  return <section className="space-y-5">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="font-heading text-2xl font-bold">My Rentals</h1>
        <p className="mt-1 text-sm text-gray-600">Check pickup dates, payment status and dealer contact details.</p>
      </div>
      {booking ? <Button variant="neutral" size="sm" onClick={clear}><ArrowLeft size={16}/>All rentals</Button> :
        <Link to="/listings" className={buttonClasses({size:"sm"})}>Explore vehicles</Link>}
    </header>
    {failed ? <p role="alert">Unable to load rentals. <Button size="sm" onClick={retry}>Retry</Button></p> :
      !rows ? <LoadingRegion label="Loading rentals"><CardGridSkeleton count={3} className="grid items-start gap-5 md:grid-cols-2 2xl:grid-cols-3"/></LoadingRegion> : <>
      {!booking && rows.length > 0 && <div className="flex flex-wrap items-center gap-3">
        <select aria-label="Booking status" className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-amber-400" value={status} onChange={e => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {["pending","approved",...rentalStages,"completed","cancelled"].map(s => <option key={s} value={s}>{s[0].toUpperCase()+s.slice(1)}</option>)}
        </select>
        <span role="status" className="text-sm text-gray-600">{matches?.length} of {rows.length} rentals</span>
        {(status || search) && <Button size="sm" variant="neutral" onClick={clear}>Clear filters</Button>}
      </div>}
      {!matches?.length ? <div className="rounded-xl border border-gray-200 py-10 text-center">
        <CalendarDays className="mx-auto mb-3 text-amber-600"/>
        <p>{booking ? "This booking is unavailable." : rows.length ? "No matching rentals." : "Your first rental will appear here."}</p>
      </div> : <div className={booking ? "max-w-2xl" : "grid items-start gap-5 md:grid-cols-2 2xl:grid-cols-3"}>
        {matches.map(r => <RentalCard key={r._id} rental={r} expanded={!!booking}/>)}
      </div>}
    </>}
  </section>;
}
