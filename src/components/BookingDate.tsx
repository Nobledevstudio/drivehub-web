import { today } from "../utils/rental";

type Props = {
  start: string;
  end: string;
  onChange: (start: string, end: string) => void;
};

export default function BookingDate({ start, end, onChange }: Props) {
  const field = "mt-1 block w-full rounded-lg border border-gray-300 p-2 outline-none focus:border-amber-500";
  return <div className="grid gap-4 text-sm text-gray-700 md:grid-cols-2">
    <label>Start Date
      <input className={field} type="date" min={today()} value={start}
        onChange={e => onChange(e.target.value, e.target.value < end ? end : "")} />
    </label>
    <label>End Date
      <input className={field} type="date" min={start || today()} value={end}
        onChange={e => onChange(start, e.target.value)} />
    </label>
    {start && end && end <= start && <p role="alert" className="text-red-700">End date must be after the start date.</p>}
  </div>;
}
