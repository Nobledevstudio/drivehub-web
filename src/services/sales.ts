import { api } from "./api";
import type { SessionUser } from "./authServices";
import type { CarItem } from "../data/carData";

export type Role = SessionUser["role"];
export const stages = {
  requested:"Awaiting offer", offered:"Price proposed", reserved:"Awaiting payment",
  checkout:"Paystack checkout", receipt:"Awaiting dealer receipt", review:"Admin review",
  paid:"Payment verified", handover:"Awaiting collection", sold:"Sold", cancelled:"Cancelled",
  legacy:"Previous record",
};
export interface Sale {
  _id:string;
  user?: {name:string; email:string; profileImage?:string} | null;
  dealer?: {name:string; email:string; profileImage?:string} | null;
  car?: CarItem | null;
  vehicle?: {brand:string; model:string; year:number; color:string; images:string[]};
  inspection?:string;
  stage?:keyof typeof stages;
  priceKobo?:number;
  status:string;
  paymentStatus:string;
  paymentMethod?:"online"|"offline";
  paymentReference?:string;
  createdAt:string;
  updatedAt:string;
  acceptedAt?:string;
  soldAt?:string;
  paidAt?:string;
  history?:{action:string;at:string;reference?:string}[];
}

export const actions = {
  offer:["Propose price","Enter the full selling price. Sending this offer reserves the vehicle until the sale is cancelled or completed."],
  decline:["Decline request","Close this request without reserving the vehicle."],
  accept:["Accept price","Confirm the full price shown above. You can then choose Paystack or pay the dealer directly."],
  cancel:["Cancel purchase","Close your request and release any reservation."],
  withdraw:["Withdraw offer","Cancel the sale and return the vehicle to available inventory."],
  online:["Pay with Paystack","Continue to secure checkout. Use this option only if you have not already paid the dealer. Once started, this checkout is the payment method for this sale."],
  offline:["Report offline payment","Only continue after paying the dealer directly. Enter the transfer or receipt reference. Never include a PIN, card number or account credentials."],
  receipt:["Confirm receipt","Check your own transaction records for this exact amount and reference. Confirm only after receiving cleared funds. An admin must verify next."],
  dispute:["Return for correction","Return an incorrect reference to the customer. This does not issue a refund."],
  verify:["Verify payment","Independently check the transfer or receipt against the agreed price and dealer confirmation. Verification authorizes handover."],
  return:["Return for correction","Send the reference back for correction. Dealer confirmation will be required again."],
  handover:["Record handover","Continue only after handing over the vehicle, keys and documents to the buyer."],
  collect:["Confirm collection","Confirm that you received the vehicle, keys and documents. This completes the sale and marks the vehicle sold."],
  check:["Check payment","Check the saved transaction directly with Paystack. This does not charge you."],
} as const;
export type Action = keyof typeof actions;

const allowed: Partial<Record<NonNullable<Sale["stage"]>,Partial<Record<Role,Action[]>>>> = {
  requested:{dealer:["offer","decline"],customer:["cancel"]},
  offered:{customer:["accept","cancel"],dealer:["withdraw"]},
  reserved:{customer:["online","offline","cancel"],dealer:["withdraw"]},
  checkout:{customer:["check","online"]},
  receipt:{dealer:["receipt","dispute"]},
  review:{admin:["verify","return"]},
  paid:{dealer:["handover"]},
  handover:{customer:["collect"]},
};
export function options(row:Sale,role:Role) {
  if (!row.stage && role==="customer" && row.status==="pending" && row.paymentStatus==="pending")
    return ["cancel"] as Action[];
  if (row.stage==="reserved" && row.history?.some(item=>item.action==="offline"))
    return role==="customer" ? ["offline"] as Action[] : [];
  return allowed[row.stage || "legacy"]?.[role] || [];
}
export function title(row:Sale) {
  const car = row.vehicle?.brand ? row.vehicle : row.car;
  return car ? [car.year,car.brand,car.model].filter(Boolean).join(" ") : "Vehicle unavailable";
}
export const price = (row:Sale) => row.priceKobo ?
  (row.priceKobo/100).toLocaleString("en-NG",{style:"currency",currency:"NGN",minimumFractionDigits:row.priceKobo%100 ? 2 : 0}) : "Awaiting offer";

export async function loadSales(role:Role,signal:AbortSignal):Promise<Sale[]> {
  const url = {customer:"/purchases/user",dealer:"/purchases/dealer",admin:"/admin/purchases"}[role];
  const {data} = await api.get(url,{signal,timeout:15000});
  const rows:Sale[] = role === "customer" ? data.purchase : data.purchases;
  if (!Array.isArray(rows)) throw new Error("Invalid response");
  return rows.sort((a,b)=>Date.parse(b.updatedAt)-Date.parse(a.updatedAt));
}

export async function updateSale(row:Sale,action:Action,value:string) {
  let priceKobo = action === "accept" ? row.priceKobo : undefined;
  if (action === "offer") {
    if (!/^\d+(\.\d{1,2})?$/.test(value)) throw new Error("Use a positive amount with up to two decimal places.");
    const [whole,fraction=""] = value.split(".");
    priceKobo = Number(whole+fraction.padEnd(2,"0"));
    if (!Number.isSafeInteger(priceKobo) || priceKobo <= 0) throw new Error("Enter a valid selling price.");
  }
  const {data} = await api.patch("/purchases/"+row._id+"/action",{
    action, version:row.updatedAt, priceKobo, reference:action==="offline"?value.trim():undefined,
  },{timeout:30000});
  if (action==="online") {
    const url = new URL(data.data.authorizationUrl);
    if (url.origin !== "https://checkout.paystack.com") throw new Error("Unexpected checkout address.");
    window.location.assign(url.href);
  }
}
