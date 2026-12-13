import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";
import type { CarItem } from "../../data/carData";
import { deleteVehicle, moderateVehicle } from "../../services/adminServices";
import Button from "../ui/Button";
import { availability, carName, isPublic, priceLabel, shortDate } from "./vehicleList";

const titles = {
  view: "Vehicle details", approved: "Approve vehicle", rejected: "Reject vehicle",
  pending: "Return to review", availability: "Set availability", delete: "Delete vehicle",
};

export type VehicleAction = keyof typeof titles;

interface Props {
  car: CarItem;
  mode: VehicleAction;
  close: () => void;
  onChange: (car: CarItem, deleted: boolean) => void;
}

export default function VehicleDialog({ car, mode, close, onChange }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [status, setStatus] = useState(car.status);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [image, setImage] = useState(0);
  const images = car.images?.filter(item => item?.url) || [];
  const preview: CarItem = {
    ...car, status,
    approvalStatus: mode === "view" || mode === "availability" || mode === "delete" ? car.approvalStatus : mode,
  };
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  async function save() {
    if (busy || mode === "view") return;
    setBusy(true);
    setError("");
    try {
      if (mode === "delete") {
        await deleteVehicle(car._id);
        onChange(car, true);
        toast.success("Vehicle deleted");
      } else {
        const updated = await moderateVehicle(car, mode === "availability" ? { status } : { approvalStatus: mode });
        onChange(updated, false);
        toast.success(mode === "availability" ? "Availability updated" : "Approval status updated");
      }
      close();
    } catch (err) {
      setError((axios.isAxiosError(err) && err.response?.data?.message) || "Could not save this change. Please try again.");
      setBusy(false);
    }
  }

  return (
    <dialog ref={ref} aria-labelledby="vehicle-dialog-title" onCancel={event => {
      event.preventDefault();
      if (!busy) close();
    }} className="m-auto max-h-[90dvh] w-[min(94vw,32rem)] overflow-y-auto rounded-2xl bg-white p-5 text-sm text-gray-900 shadow-xl backdrop:bg-black/40 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 id="vehicle-dialog-title" className="font-heading text-xl font-bold">{titles[mode]}</h2>
        <button type="button" aria-label="Close" disabled={busy} onClick={close} className="rounded-lg p-2 hover:bg-gray-100"><X size={18} /></button>
      </div>
      <p className="mt-4 wrap-anywhere text-base font-semibold">{car.year} {carName(car)}</p>
      <p className="mt-1 mb-4 wrap-anywhere text-gray-600">{car.dealer?.name || "Unknown dealer"} · {priceLabel(car)}</p>
      {mode === "view" ? (
        <>
          {images.length > 0 && <div className="mb-3">
            <img src={images[image].url} alt={carName(car)} className="h-48 w-full rounded-xl bg-gray-50 object-contain" />
            {images.length > 1 && <div className="mt-2 flex flex-wrap gap-2">
              {images.map((item, index) => <button type="button" key={index} aria-label={`Show image ${index + 1}`} aria-pressed={index === image}
                onClick={() => setImage(index)} className="rounded-md aria-pressed:ring-2 aria-pressed:ring-amber-500">
                <img src={item.url} alt="" className="h-10 w-14 rounded-md object-cover" />
              </button>)}
            </div>}
          </div>}
          <dl className="divide-y divide-gray-100">
            {Object.entries({
              Availability: car.status, Approval: car.approvalStatus, Marketplace: isPublic(car) ? "Published" : "Hidden",
              Listing: car.listingType, Type: car.type, Colour: car.color, Location: car.location, Fuel: car.fuel,
              Transmission: car.transmission, Seats: car.seats, "Dealer email": car.dealer?.email,
              Added: shortDate(car.createdAt), "Vehicle ID": car._id, Description: car.description,
            }).map(([key, value]) => <div key={key} className="grid grid-cols-[7rem_1fr] gap-2 py-2">
              <dt className="text-gray-500">{key}</dt><dd className="wrap-anywhere font-medium">{value || "Not provided"}</dd>
            </div>)}
          </dl>
        </>
      ) : mode === "delete" ? (
        <p>This permanently removes the listing. Vehicles with booking or purchase history cannot be deleted.</p>
      ) : (
        <>
          {mode === "availability" ? (
            <label className="block font-medium">Availability
              <select value={status} disabled={busy} onChange={e => setStatus(e.target.value as CarItem["status"])}
                className="mt-2 block w-full rounded-lg border border-gray-300 p-3 capitalize focus:ring-2 focus:ring-amber-400">
                {availability.map(value => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
          ) : <p className="capitalize">{car.approvalStatus} → {mode}</p>}
          <p className="mt-4 rounded-lg bg-gray-50 p-3 leading-6 text-gray-700">
            {mode === "availability" ? `Approval stays ${car.approvalStatus}. ` : `Availability stays ${car.status}. `}
            {isPublic(preview) ? "This vehicle will appear on the marketplace." : "This vehicle will be hidden from the marketplace."}
          </p>
        </>
      )}
      {error && <p role="alert" className="mt-4 text-red-700">{error}</p>}
      <div className="mt-5 flex flex-wrap justify-end gap-3 border-t border-gray-100 pt-4">
        <Button variant="outline" size="sm" disabled={busy} onClick={close}>{mode === "view" ? "Close" : "Cancel"}</Button>
        {mode === "delete" ? <button type="button" disabled={busy} onClick={save} className="rounded-lg bg-red-600 px-4 py-2 font-semibold text-white hover:bg-red-700 disabled:opacity-60">{busy ? "Deleting..." : "Delete vehicle"}</button>
          : mode !== "view" && <Button size="sm" disabled={busy || (mode === "availability" && status === car.status)} onClick={save}>
            {busy ? "Saving..." : mode === "availability" ? "Save changes" : titles[mode]}
          </Button>}
      </div>
    </dialog>
  );
}
