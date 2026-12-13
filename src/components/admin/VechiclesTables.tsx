import { useEffect, useId, useRef, useState } from "react";
import { Car, CheckCircle, Clock3, Eye, MoreVertical, SlidersHorizontal, Trash2, XCircle } from "lucide-react";
import type { CarItem } from "../../data/carData";
import { carName, priceLabel, shortDate } from "./vehicleList";
import VehicleDialog, { type VehicleAction } from "./VehicleDialog";

export interface VehiclesTableProps {
  cars: CarItem[];
  onChange: (car: CarItem, deleted: boolean) => void;
}

const tones: Record<string, string> = {
  available: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  reserved: "bg-amber-50 text-amber-900 ring-amber-200",
  rented: "bg-blue-50 text-blue-800 ring-blue-200",
  sold: "bg-slate-100 text-slate-700 ring-slate-200",
  pending: "bg-amber-50 text-amber-900 ring-amber-200",
  approved: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  rejected: "bg-red-50 text-red-800 ring-red-200",
};

function Badge({ value }: { value: string }) {
  const Icon = value === "approved" ? CheckCircle : value === "rejected" ? XCircle : value === "pending" ? Clock3 : null;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium capitalize ring-1 ring-inset ${tones[value] ?? tones.sold}`}>
      {Icon ? <Icon size={14} /> : <span className="size-1.5 rounded-full bg-current" />}
      {value || "Unknown"}
    </span>
  );
}

function Actions({ car, open }: { car: CarItem; open: (mode: VehicleAction) => void }) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const options = [
    ["view", "View Details", Eye, "text-gray-800 hover:bg-gray-50"],
    ["availability", "Set availability", SlidersHorizontal, "text-blue-700 hover:bg-blue-50"],
    ["approved", "Approve", CheckCircle, "text-emerald-700 hover:bg-emerald-50"],
    ["rejected", "Reject", XCircle, "text-red-700 hover:bg-red-50"],
    ["pending", "Return to review", Clock3, "text-amber-800 hover:bg-amber-50"],
    ["delete", "Delete", Trash2, "text-red-700 hover:bg-red-50 border-t border-gray-100"],
  ] as const;

  return <>
    <button ref={trigger} type="button" popoverTarget={id} aria-label={`Actions for ${carName(car)}`}
      className="rounded-lg p-2.5 text-gray-600 hover:bg-gray-100 focus-visible:ring-2 focus-visible:ring-amber-400">
      <MoreVertical size={18} />
    </button>
    <div id={id} popover="auto" data-vehicle-menu=""
      className="fixed inset-auto m-0 max-h-[90dvh] w-52 overflow-y-auto rounded-xl border border-gray-200 bg-white py-1 shadow-lg"
      onToggle={event => {
        const panel = event.currentTarget;
        const anchor = trigger.current?.getBoundingClientRect();
        if (!anchor || !panel.matches(":popover-open")) return;
        panel.style.left = Math.max(8, anchor.right - panel.offsetWidth) + "px";
        panel.style.top = Math.max(8, anchor.bottom + panel.offsetHeight < innerHeight - 8
          ? anchor.bottom : anchor.top - panel.offsetHeight) + "px";
        panel.querySelector("button")?.focus({ preventScroll: true });
      }}>
      {options.map(([mode, title, Icon, color]) => mode === car.approvalStatus ? null : (
        <button type="button" key={mode} className={`flex w-full items-center gap-3 px-4 py-3 text-sm ${color}`}
          onClick={event => {
            event.currentTarget.parentElement?.hidePopover();
            trigger.current?.focus({ preventScroll: true });
            open(mode);
          }}>
          <Icon size={16} />{title}
        </button>
      ))}
    </div>
  </>;
}

export default function VehiclesTable({ cars, onChange }: VehiclesTableProps) {
  const [dialog, setDialog] = useState<{ car: CarItem; mode: VehicleAction } | null>(null);
  useEffect(() => {
    const dismiss = (event: Event) => {
      const menu = document.querySelector<HTMLElement>("[data-vehicle-menu]:popover-open");
      if (event.target !== menu) menu?.hidePopover();
    };
    document.addEventListener("scroll", dismiss, true);
    window.addEventListener("resize", dismiss);
    return () => {
      document.removeEventListener("scroll", dismiss, true);
      window.removeEventListener("resize", dismiss);
    };
  }, []);

  if (!cars.length) return <p className="rounded-xl border border-gray-200 bg-white py-12 text-center text-gray-500">No vehicles found.</p>;

  return (
    <div className="@container">
      <table className="block w-full text-left text-sm @[960px]:table @[960px]:table-fixed @[960px]:overflow-hidden @[960px]:rounded-xl @[960px]:ring-1 @[960px]:ring-gray-200">
        <thead className="hidden bg-gray-50 text-xs text-gray-600 @[960px]:table-header-group">
          <tr>{["Vehicle", "Dealer", "Price", "Availability", "Approval", "Added", ""].map((label, i) => (
            <th key={label} scope="col" className="px-3 py-4 font-semibold" style={{ width: ["26%", "19%", "15%", "13%", "13%", "9%", "5%"][i] }}>
              {label || <span className="sr-only">Actions</span>}
            </th>
          ))}</tr>
        </thead>
        <tbody className="grid gap-3 @[640px]:grid-cols-2 @[960px]:table-row-group">
          {cars.map(car => (
            <tr key={car._id} className="relative grid min-w-0 grid-cols-2 items-start gap-4 rounded-xl border border-gray-200 bg-white p-4 align-middle hover:bg-gray-50/60 @[960px]:table-row @[960px]:border-x-0 @[960px]:border-b-0">
              <td className="col-span-2 min-w-0 pr-10 @[960px]:px-3 @[960px]:py-4">
                <div className="flex items-center gap-3">
                  <div className="relative grid h-14 w-20 shrink-0 place-items-center overflow-hidden rounded-lg bg-gray-100 text-gray-400">
                    <Car size={24} />
                    {car.images?.[0]?.url && <img className="absolute inset-0 size-full object-cover" loading="lazy" src={car.images[0].url} alt="" onError={e => { e.currentTarget.hidden = true; }} />}
                  </div>
                  <div className="min-w-0 wrap-anywhere">
                    <p className="font-semibold text-gray-900">{carName(car)}</p>
                    <p className="mt-1 text-xs capitalize text-gray-500">{[car.year, car.color, car.listingType].filter(Boolean).join(" · ")}</p>
                  </div>
                </div>
              </td>
              <td className="wrap-anywhere @[960px]:px-3">
                <p className="font-medium text-gray-800">{car.dealer?.name || "Unknown dealer"}</p>
                <p className="mt-1 text-xs text-gray-500">{car.dealer?.email}</p>
              </td>
              <td className="wrap-anywhere font-medium tabular-nums @[960px]:px-3">{priceLabel(car)}</td>
              <td className="@[960px]:px-3"><span className="mb-1 block text-xs text-gray-500 @[960px]:hidden">Availability</span><Badge value={car.status} /></td>
              <td className="@[960px]:px-3"><span className="mb-1 block text-xs text-gray-500 @[960px]:hidden">Approval</span><Badge value={car.approvalStatus} /></td>
              <td className="col-span-2 text-xs text-gray-500 @[960px]:px-3"><span className="@[960px]:hidden">Added </span>{shortDate(car.createdAt)}</td>
              <td className="absolute top-3 right-2 text-center @[960px]:static">
                <Actions car={car} open={mode => setDialog({ car, mode })} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {dialog && <VehicleDialog {...dialog} close={() => setDialog(null)} onChange={onChange} />}
    </div>
  );
}
