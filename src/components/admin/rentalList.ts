import { rentalStage } from "../../utils/rental";
import type { CarItem } from "../../data/carData";

interface Contact { name: string; email: string; _id: string }
export interface Booking {
  returnConflict?: boolean;
  pickedUpAt?: string;
  returnedAt?: string;
  _id: string;
  user: Contact | null;
  dealer: Contact | null;
  car: CarItem | null;
  startDate: string;
  endDate: string;
  status: string;
  paymentStatus: string;
  updatedAt: string;
  pickup?: string;
  dailyRate?: number;
  subtotal?: number;
  insurance?: boolean;
  note?: string;
}

export const vehicle = (b: Booking) => b.car ? [b.car.brand,b.car.model].join(" ") : "Vehicle unavailable";
export const rentalDate = (date: string) => !date || !Number.isFinite(Date.parse(date)) ? "Unknown" :
  new Date(date).toLocaleDateString("en-GB", {day:"numeric", month:"short", year:"numeric", timeZone:"UTC"});
export const days = (b: Booking) => (Date.parse(b.endDate) - Date.parse(b.startDate)) / 86400000;

export function exportRentals(rows: Booking[]) {
  const cells = [
    ["Booking ID","Customer","Email","Dealer","Vehicle","Vehicle ID","Type","Start","End","Booking status","Payment","Daily rate (NGN)","Subtotal (NGN)"],
    ...rows.map(b => [b._id,b.user?.name,b.user?.email,b.dealer?.name,vehicle(b),b.car?._id,b.car?.type,
      rentalDate(b.startDate),rentalDate(b.endDate),rentalStage(b),b.paymentStatus,b.dailyRate,b.subtotal]),
  ];
  const csv = cells.map(row => row.map(value => {
    const raw = String(value ?? "");
    const safe = /^\s*[=+@-]/.test(raw) ? "'" + raw : raw;
    return '"' + safe.replaceAll('"','""') + '"';
  }).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF",csv],{type:"text/csv;charset=utf-8"}));
  const a = document.createElement("a");
  a.href = url;
  a.download = "drivehub-rentals.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url),1000);
}
