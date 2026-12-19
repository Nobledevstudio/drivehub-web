import { useState } from "react";
import axios from "axios";
import { Clock, Lock } from "lucide-react";
import Button from "./ui/Button";
import { startBookingPayment } from "../services/paymentServices";
import { formatNaira } from "../utils/carFilters";
import { useNow } from "../hooks/useNow";
import { formatRemaining, isAwaitingPayment, type PayableBooking } from "../utils/bookingPayment";

/** "Pay now" panel for an approved booking inside its 24-hour payment window. Renders nothing otherwise. */
export default function BookingPayment({ booking }: { booking: PayableBooking }) {
  const now = useNow();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!isAwaitingPayment(booking, now)) return null;

  const due = booking.paymentDueAt ? Date.parse(booking.paymentDueAt) : null;
  const urgent = due !== null && due - now < 3 * 3600e3;

  const pay = async () => {
    setBusy(true);
    setError("");
    try {
      const { authorizationUrl } = await startBookingPayment(booking._id);
      // Paystack's hosted checkout; it returns to /customer/payments/callback.
      window.location.assign(authorizationUrl);
    } catch (err) {
      setError(axios.isAxiosError(err) && err.response?.data?.message
        ? err.response.data.message
        : "We couldn't start the payment. Check your connection and try again.");
      setBusy(false);
    }
  };

  return (
    <div className={`space-y-3 rounded-xl border p-3 ${urgent ? "border-red-200 bg-red-50" : "border-amber-200 bg-amber-50"}`}>
      <div className="flex items-start gap-2">
        <Clock size={18} className={`mt-0.5 shrink-0 ${urgent ? "text-red-700" : "text-amber-700"}`} />
        <p className="text-gray-800">
          <strong>Approved. Payment due</strong>
          {due !== null && <>
            {" "}by {new Date(due).toLocaleString("en-NG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
            <span className={urgent ? "font-semibold text-red-700" : "text-gray-600"}> ({formatRemaining(due - now)} left)</span>
          </>}
          . Unpaid bookings are cancelled after 24 hours.
        </p>
      </div>
      <Button fullWidth size="sm" onClick={pay} disabled={busy}>
        <Lock size={16} />
        {busy ? "Opening Paystack…" : `Pay ${booking.subtotal != null ? formatNaira(booking.subtotal) : "now"} with Paystack`}
      </Button>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
