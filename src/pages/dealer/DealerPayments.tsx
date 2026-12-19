import PaymentCenter from "../Payments";
import DealerRecords from "./DealerRecords";

export default function DealerPayments() {
  return <PaymentCenter><DealerRecords payments/></PaymentCenter>;
}
