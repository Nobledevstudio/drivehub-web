import { useState } from "react";
import { Link, Navigate, useLocation, useParams } from "react-router-dom";
import axios from "axios";
import { CalendarCheck } from "lucide-react";
import { api } from "../services/api";
import { getCurrentUser } from "../services/authServices";
import { useCar } from "../hooks/useCar";
import CarLoadFallback from "../components/CarLoadFallback";
import { CheckoutSkeleton } from "../components/CarFlowSkeletons";
import Button from "../components/ui/Button";
import { hasRentalCalendar, overlapsRental, rentalDays, type RentalDraft } from "../utils/rental";
import { formatNaira } from "../utils/carFilters";

export default function CheckOutPage() {
  const { id } = useParams();
  const { state } = useLocation();
  const draft: RentalDraft | undefined = state?.draft;
  const { car, state: loading, reload } = useCar(id);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reference, setReference] = useState("");
  const user = getCurrentUser();
  const back = "/car/" + id + "/book";

  if (reference) return <section className="mx-auto max-w-xl space-y-4 px-4 py-16 text-center">
    <CalendarCheck size={42} className="mx-auto text-green-700" />
    <h1 className="font-heading text-3xl font-bold">Booking request received</h1>
    <p>Reference {reference}. Your request is pending approval. No payment was taken.</p>
    <Link className="block underline" to="/customer/rentals" replace>View my rentals</Link>
  </section>;

  if (!draft || state.carId !== id || !rentalDays(draft.startDate, draft.endDate)) return <Navigate to={back} replace />;
  if (!car || loading !== "ready") return <CarLoadFallback state={loading === "ready" ? "not-found" : loading} onRetry={reload} skeleton={<CheckoutSkeleton />} />;
  const rate = car.pricing?.rent ?? 0;
  if (car.listingType !== "rent" || (car.status !== "available" && !hasRentalCalendar(car)) || rate <= 0) return <Navigate to={"/car/" + id} replace />;
  const conflict = overlapsRental(car, draft);
  const days = rentalDays(draft.startDate, draft.endDate);

  async function submit() {
    if (busy || conflict) return;
    setBusy(true);
    setError("");
    try {
      const response = await api.post("/bookings", { ...draft, carId: id, expectedRate: rate });
      setReference(response.data.booking._id);
    } catch (err) {
      setError((axios.isAxiosError(err) && err.response?.data?.message) || "Could not submit the booking. Please try again.");
      setBusy(false);
    }
  }

  return <section className="mx-auto max-w-4xl px-4 py-10">
    <h1 className="mb-6 font-heading text-3xl font-bold">Checkout</h1>
    <div className="grid gap-6 md:grid-cols-2">
      <div className="space-y-4 rounded-2xl border border-gray-200 p-5">
        <h2 className="text-xl font-semibold">{car.brand} {car.model}</h2>
        <p>{draft.startDate} → {draft.endDate}</p>
        <p>Customer · {user?.name}</p>
        <p>Pickup · {draft.pickup || car.location}</p>
        {draft.note && <p className="wrap-anywhere">Note · {draft.note}</p>}
        {draft.insurance && <p>Insurance quote requested separately</p>}
        <Link className="block text-sm underline" to={back} state={{ draft }}>Edit booking</Link>
      </div>
      <div className="space-y-4 rounded-2xl border border-gray-200 p-5">
        <h2 className="text-xl font-semibold">Booking summary</h2>
        <p>{formatNaira(rate)} × {days} {days === 1 ? "day" : "days"}</p>
        <p className="font-heading text-2xl font-bold">Rental subtotal · {formatNaira(rate * days)}</p>
        <p className="rounded-xl bg-amber-50 p-3 text-sm">This sends a request to the dealer. Insurance and additional fees are excluded. No payment is taken.</p>
        {state.rate !== rate && <p role="alert">The rate has changed. Review the updated subtotal before submitting.</p>}
        {error && <p role="alert" className="text-red-700">{error}</p>}
        {conflict && <p role="alert" className="text-red-700">These dates are no longer available. <Link className="underline" to={back}>Change dates</Link></p>}
        <Button fullWidth disabled={busy || conflict} onClick={submit}>{busy ? "Submitting..." : "Confirm booking request"}</Button>
      </div>
    </div>
  </section>;
}
