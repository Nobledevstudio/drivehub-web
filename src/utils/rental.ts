import type { CarItem } from "../data/carData";

export const hasRentalCalendar = (car: CarItem) =>
  car.listingType === "rent" && car.status !== "sold" && !!car.rentalPeriods?.length;

export const overlapsRental = (car: CarItem, draft: RentalDraft) =>
  car.rentalPeriods?.some(({ start, end }) => draft.startDate < end && draft.endDate > start) ?? false;

export type RentalDraft = {
  startDate: string;
  endDate: string;
  pickup: string;
  note: string;
  insurance: boolean;
};

export function today(now = Date.now()) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Africa/Lagos" }).format(now);
}

export interface RentalState {
  _id: string;
  status: string;
  paymentStatus?: string;
  refundDue?: boolean;
  kind?: string;
  startDate?: string;
  endDate?: string;
  pickedUpAt?: string;
  returnedAt?: string;
  returnConflict?: boolean;
}

export function rentalStage(row: RentalState, now = Date.now()) {
  if (row.kind === "Purchase" || !["pending","approved"].includes(row.status)) return row.status;
  if (row.returnConflict) return "awaiting return";
  if (row.status !== "approved" || row.paymentStatus !== "completed" || !row.startDate || !row.endDate) return row.status;
  const day = today(now);
  const ended = day >= row.endDate.slice(0,10);
  if (row.pickedUpAt) return ended ? "overdue" : "active";
  if (row.refundDue) return "payment review";
  if (ended) return "pickup missed";
  return day >= row.startDate.slice(0,10) ? "pickup due" : "reserved";
}

export const rentalStages = ["reserved","pickup due","active","overdue","awaiting return","pickup missed","payment review"];

export function rentalDays(start: string, end: string) {
  const days = (Date.parse(end) - Date.parse(start)) / 86400000;
  return start >= today() && Number.isInteger(days) && days > 0 ? days : 0;
}
