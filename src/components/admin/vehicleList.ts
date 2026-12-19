import type { CarItem } from "../../data/carData";

export const availability = ["available", "reserved", "rented", "sold"] as const;
export const approvals = ["pending", "approved", "rejected"] as const;

export const carName = (car: CarItem) => [car.brand, car.model].filter(Boolean).join(" ") || "Unnamed vehicle";
export const isActive = (car: CarItem) => car.approvalStatus === "approved" && car.status !== "sold";
import { hasRentalCalendar } from "../../utils/rental";
export const isPublic = (car: CarItem) => car.approvalStatus === "approved" && (car.status === "available" || hasRentalCalendar(car));
export const shortDate = (value: string) => Number.isNaN(Date.parse(value)) ? "Unknown" :
  new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

const currency = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", minimumFractionDigits: 0 });
export function priceLabel(car: CarItem) {
  const modes = car.listingType === "both" ? ["buy", "rent"] as const : [car.listingType];
  return modes.map(mode => {
    const price = car.pricing?.[mode];
    return price != null && Number.isFinite(price)
      ? currency.format(price) + (mode === "rent" ? " / day" : "")
      : "Price not set";
  }).join(" · ");
}

export function exportVehicles(cars: CarItem[]) {
  const rows = [
    ["ID", "Vehicle", "Year", "Dealer", "Email", "Location", "Type", "Fuel", "Listing", "Sale (NGN)", "Daily (NGN)", "Availability", "Approval", "Published", "Added"],
    ...cars.map(c => [c._id, carName(c), c.year, c.dealer?.name, c.dealer?.email, c.location, c.type, c.fuel,
      c.listingType, c.pricing?.buy, c.pricing?.rent, c.status, c.approvalStatus, isPublic(c) ? "Yes" : "No", shortDate(c.createdAt)]),
  ];
  const csv = rows.map(row => row.map(value => {
    const text = String(value ?? "");
    const safe = /^\s*[=+@-]/.test(text) ? "'" + text : text;
    return '"' + safe.replaceAll('"', '""') + '"';
  }).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "drivehub-vehicles.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
