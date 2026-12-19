import PaymentCenter from "../Payments";
import Sales from "../Sales";

export default function Payments() {
  return <PaymentCenter><Sales payments/></PaymentCenter>;
}
