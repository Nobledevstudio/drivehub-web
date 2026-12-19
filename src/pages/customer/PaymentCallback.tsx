import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import axios from "axios";
import { CheckCircle2, CircleAlert, RotateCcw } from "lucide-react";
import Button from "../../components/ui/Button";
import { Bone } from "../../components/common/PageSkeletons";
import { buttonClasses } from "../../components/ui/buttonStyles";
import { verifyBookingPayment, verifyPurchasePayment, type PaymentResult } from "../../services/paymentServices";

type State = { kind: "checking" } | { kind: PaymentResult; message: string; bookingId?: string; purchaseId?: string } | { kind: "error"; message: string };

/** Paystack returns here with ?reference=…; the server confirms with Paystack before anything is marked paid. */
export default function PaymentCallback() {
  const [params] = useSearchParams();
  const reference = params.get("reference") || params.get("trxref") || "";
  const purchase = reference.startsWith("DHP-");
  const [result, setResult] = useState<State>({ kind: "checking" });
  const [attempt, setAttempt] = useState(0);
  const state: State = reference ? result
    : { kind: "error", message: "This page needs a payment reference. Open your booking from My Rentals." };

  useEffect(() => {
    if (!reference) return;
    let cancelled = false;
    (purchase ? verifyPurchasePayment(reference) : verifyBookingPayment(reference))
      .then((data) => { if (!cancelled) setResult({ ...data, kind: data.result }); })
      .catch((err) => {
        if (cancelled) return;
        const message = axios.isAxiosError(err) && err.response?.data?.message;
        setResult({ kind: "error", message: message || "We couldn't confirm your payment yet. If charged, check the reference before attempting another payment." });
      });
    return () => { cancelled = true; };
  }, [reference, attempt, purchase]);

  const check = () => {
    setResult({ kind: "checking" });
    setAttempt((n) => n + 1);
  };

  const bookingLink = purchase ? "/customer/purchases" + ("purchaseId" in state && state.purchaseId ? "?sale="+state.purchaseId : "") : state.kind !== "checking" && "bookingId" in state && state.bookingId
    ? `/customer/rentals?booking=${state.bookingId}` : "/customer/rentals";

  return (
    <section className="mx-auto max-w-lg py-10">
      <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm" aria-live="polite">
        {state.kind === "checking" ? <>
          <Bone className="mx-auto size-11 animate-pulse rounded-full" />
          <h1 className="font-heading text-2xl font-bold">Confirming your payment…</h1>
          <p className="text-gray-600">This usually takes a few seconds. Please don't close this page.</p>
          {/* Shape of the result (message and action) so the card doesn't jump when it arrives. */}
          <div className="space-y-4 animate-pulse">
            <Bone className="mx-auto h-4 w-3/4" />
            <Bone className="h-11 w-full rounded-lg" />
          </div>
        </> : state.kind === "paid" ? <>
          <CheckCircle2 className="mx-auto text-green-600" size={44} />
          <h1 className="font-heading text-2xl font-bold">Payment confirmed</h1>
          <p className="text-gray-600">{state.message}</p>
          <Link to={bookingLink} className={buttonClasses({ fullWidth: true })}>{purchase ? "View purchase" : "View booking"}</Link>
        </> : <>
          <CircleAlert className={`mx-auto ${state.kind === "refund" ? "text-blue-600" : "text-red-600"}`} size={44} />
          <h1 className="font-heading text-2xl font-bold">
            {state.kind === "unpaid" ? "Payment not completed" : state.kind === "refund" ? "Refund status" : "We couldn't confirm the payment"}
          </h1>
          <p className="text-gray-600">{state.message}</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            {state.kind === "error" && reference && (
              <Button variant="neutral" fullWidth onClick={() => check()}><RotateCcw size={16} />Check again</Button>
            )}
            <Link to={bookingLink} className={buttonClasses({ fullWidth: true })}>
              {purchase ? "My Purchases" : state.kind === "unpaid" ? "Back to booking" : "My Rentals"}
            </Link>
          </div>
        </>}
        {reference && <p className="select-all text-xs text-gray-400">Reference {reference}</p>}
      </div>
    </section>
  );
}
