import { api } from "./api";

export type PaymentResult = "paid" | "unpaid" | "refund";

/** POST /payments/bookings/:id/paystack: starts Paystack checkout for an approved, unpaid booking. */
export const startBookingPayment = async (bookingId: string) => {
  const response = await api.post(`/payments/bookings/${encodeURIComponent(bookingId)}/paystack`);
  return response.data.data as { authorizationUrl: string; reference: string; amount: number; paymentDueAt?: string };
};

/** GET /payments/bookings/verify/:reference: the server confirms with Paystack before marking paid. */
export const verifyBookingPayment = async (reference: string) => {
  const response = await api.get(`/payments/bookings/verify/${encodeURIComponent(reference)}`, { timeout: 30000 });
  return response.data.data as { result: PaymentResult; message: string; bookingId?: string };
};

export async function verifyPurchasePayment(reference: string) {
  const response = await api.get("/purchases/verify/"+encodeURIComponent(reference), {timeout:30000});
  return response.data.data as {result:PaymentResult; message:string; purchaseId?:string};
}
