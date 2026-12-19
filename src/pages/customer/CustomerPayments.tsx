import PaymentCenter from "../Payments";
import Sales from "../Sales";

export default function CustomerPayments() {
  return <PaymentCenter><Sales payments/></PaymentCenter>;
}
