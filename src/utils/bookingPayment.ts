export interface PayableBooking {
  _id: string;
  status: string;
  paymentStatus?: string;
  paymentDueAt?: string;
  subtotal?: number;
  refundDue?: boolean;
}

/** Approved, unpaid and still inside the 24-hour window set at approval. */
export const isAwaitingPayment = (b: PayableBooking, now: number) =>
  b.status === "approved" && !b.refundDue && b.paymentStatus !== "completed"
  && !(b.paymentDueAt && Date.parse(b.paymentDueAt) <= now);

/** Approved and unpaid, but the window has passed (the server sweep will cancel it). */
export const isPaymentWindowClosed = (b: PayableBooking, now: number) =>
  b.status === "approved" && b.paymentStatus !== "completed"
  && !!b.paymentDueAt && Date.parse(b.paymentDueAt) <= now;

export const formatRemaining = (ms: number) => {
  const minutes = Math.max(1, Math.round(ms / 60000));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h}h ${m}m` : `${m}m`;
};
