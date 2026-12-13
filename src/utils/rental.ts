export type RentalDraft = {
  startDate: string;
  endDate: string;
  pickup: string;
  note: string;
  insurance: boolean;
};

export function today() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Africa/Lagos" }).format(new Date());
}

export function rentalDays(start: string, end: string) {
  const days = (Date.parse(end) - Date.parse(start)) / 86400000;
  return start >= today() && Number.isInteger(days) && days > 0 ? days : 0;
}
