import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ImagePlus, Info, X } from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";
import type { CarItem } from "../../data/carData";
import { createDealerVehicle, updateDealerVehicle, type VehicleInput } from "../../services/dealerServices";
import { carName } from "../admin/vehicleList";
import Button from "../ui/Button";

// Limits mirror backend/middleware/multer.js and the upload.array("images", 6) route.
const MAX_IMAGES = 6;
const MAX_BYTES = 5 * 1024 * 1024;
const fuels = ["petrol", "diesel", "electric", "hybrid"] as const;
const field = "mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100 disabled:bg-gray-50";
const thisYear = new Date().getFullYear();

interface Props {
  car?: CarItem;
  /** Types already used in this dealer's inventory, offered as suggestions. */
  types: string[];
  onClose: () => void;
  onSaved: (car: CarItem, created: boolean) => void;
}

export default function VehicleFormDialog({ car, types, onClose, onSaved }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const editing = Boolean(car);
  const [listingType, setListingType] = useState<"buy" | "rent">(car?.listingType === "rent" ? "rent" : "buy");
  const [images, setImages] = useState<File[]>([]);
  const [imageError, setImageError] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const previews = useMemo(() => images.map(file => URL.createObjectURL(file)), [images]);

  useEffect(() => () => previews.forEach(url => URL.revokeObjectURL(url)), [previews]);
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);

  function addImages(files: FileList | null) {
    const picked = Array.from(files ?? []);
    const valid = picked.filter(file => file.type.startsWith("image/") && file.size <= MAX_BYTES);
    const room = MAX_IMAGES - images.length;
    const problems = [];
    if (valid.length < picked.length) problems.push("Only image files up to 5 MB are accepted.");
    if (valid.length > room) problems.push(`You can upload up to ${MAX_IMAGES} photos.`);
    setImageError(problems.join(" "));
    setImages([...images, ...valid.slice(0, Math.max(0, room))]);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    const number = (key: string) => text(key) === "" ? null : Number(text(key));
    const input: VehicleInput = {
      brand: text("brand"), model: text("model"), year: Number(text("year")),
      type: text("type"), color: text("color"), location: text("location"),
      fuel: text("fuel") as VehicleInput["fuel"],
      transmission: (text("transmission") || null) as VehicleInput["transmission"],
      seats: number("seats"),
      airConditioning: data.get("airConditioning") === "on",
      description: text("description"),
      listingType,
      pricing: { [listingType]: Number(text("price")) },
    };
    setError("");
    setBusy(true);
    try {
      const saved = car ? await updateDealerVehicle(car._id, input) : await createDealerVehicle(input, images);
      onSaved(saved, !car);
      toast.success(car ? "Vehicle updated and sent for review" : "Vehicle submitted for review");
    } catch (err) {
      setError((axios.isAxiosError(err) && typeof err.response?.data?.message === "string" && err.response.data.message) ||
        "Could not save this vehicle. Check your connection and try again.");
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} aria-labelledby="vehicle-form-title" onCancel={event => {
      event.preventDefault();
      if (!busy) onClose();
    }} className="m-auto max-h-[92dvh] w-[min(94vw,42rem)] overflow-y-auto rounded-2xl bg-white p-5 text-gray-900 shadow-xl backdrop:bg-black/40 sm:p-6">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 id="vehicle-form-title" className="font-heading text-xl font-bold">{editing ? "Edit vehicle" : "Add vehicle"}</h2>
          {car && <p className="mt-1 wrap-anywhere text-sm text-gray-500">{car.year} {carName(car)}</p>}
        </div>
        <button type="button" disabled={busy} onClick={onClose} aria-label="Close" className="rounded-lg p-2 hover:bg-gray-100"><X size={18} /></button>
      </div>

      <p className="mb-5 flex gap-2 rounded-lg bg-amber-50 p-3 text-sm leading-6 text-amber-900">
        <Info size={18} className="mt-0.5 shrink-0" />
        {editing
          ? car?.approvalStatus === "approved"
            ? "Saving sends this listing back to admin review. It is hidden from the marketplace until approved again."
            : "Saving sends this listing back to admin review."
          : "New listings appear on the marketplace after an admin approves them."}
      </p>

      <form onSubmit={submit} className="text-sm">
        <fieldset disabled={busy} className="grid gap-4 font-medium sm:grid-cols-2">
          <label>Brand<input name="brand" defaultValue={car?.brand} required maxLength={60} placeholder="e.g. Toyota" className={field} /></label>
          <label>Model<input name="model" defaultValue={car?.model} required maxLength={60} placeholder="e.g. Camry" className={field} /></label>
          <label>Year<input name="year" type="number" inputMode="numeric" defaultValue={car?.year} required min={1950} max={thisYear + 1} className={field} /></label>
          <label>Body type
            <input name="type" list="vehicle-types" defaultValue={car?.type} required maxLength={40} placeholder="e.g. Sedan" className={field} />
            <datalist id="vehicle-types">{types.map(type => <option key={type} value={type} />)}</datalist>
          </label>
          <label>Colour<input name="color" defaultValue={car?.color} required maxLength={40} className={field} /></label>
          <label>Location<input name="location" defaultValue={car?.location} required maxLength={80} placeholder="e.g. Lagos" className={field} /></label>
          <label>Fuel
            <select name="fuel" defaultValue={car?.fuel ?? ""} required className={field + " capitalize"}>
              <option value="" disabled>Select fuel</option>
              {fuels.map(fuel => <option key={fuel} value={fuel}>{fuel}</option>)}
            </select>
          </label>
          <label>Transmission <span className="font-normal text-gray-500">(optional)</span>
            <select name="transmission" defaultValue={car?.transmission ?? ""} className={field}>
              <option value="">Not specified</option>
              <option value="automatic">Automatic</option>
              <option value="manual">Manual</option>
            </select>
          </label>
          <label>Seats <span className="font-normal text-gray-500">(optional)</span>
            <input name="seats" type="number" inputMode="numeric" defaultValue={car?.seats ?? ""} min={1} max={60} className={field} />
          </label>
          <label className="flex items-center gap-3 self-end rounded-lg border border-gray-300 px-3 py-2.5">
            <input name="airConditioning" type="checkbox" defaultChecked={car?.airConditioning ?? true} className="size-4 accent-amber-500" />
            Air conditioning
          </label>

          <fieldset className="sm:col-span-2">
            <legend>Listing type</legend>
            <div className="mt-1 grid grid-cols-2 gap-3">
              {(["buy", "rent"] as const).map(mode => (
                <label key={mode} className="flex cursor-pointer items-center gap-3 rounded-lg border border-gray-300 px-3 py-2.5 font-normal has-checked:border-amber-500 has-checked:bg-amber-50 has-focus-visible:ring-2 has-focus-visible:ring-amber-400">
                  <input type="radio" name="listingType" value={mode} checked={listingType === mode} onChange={() => setListingType(mode)} className="accent-amber-500" />
                  {mode === "buy" ? "For sale" : "For rent"}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="sm:col-span-2">{listingType === "buy" ? "Sale price (NGN)" : "Daily rental price (NGN)"}
            <input key={listingType} name="price" type="number" inputMode="numeric" required min={1} step="any"
              defaultValue={car?.pricing?.[listingType] ?? ""} className={field + " tabular-nums"} />
          </label>
          <label className="sm:col-span-2">Description <span className="font-normal text-gray-500">(optional)</span>
            <textarea name="description" defaultValue={car?.description} rows={4} maxLength={2000} className={field + " resize-y"} />
          </label>

          <div className="sm:col-span-2">
            <p>Photos</p>
            {editing ? (
              <>
                {car?.images?.some(image => image?.url) ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {car.images.filter(image => image?.url).map((image, i) => <img key={i} src={image.url} alt="" className="h-16 w-24 rounded-lg bg-gray-100 object-cover" />)}
                  </div>
                ) : <p className="mt-1 font-normal text-gray-500">No photos on this listing.</p>}
                <p className="mt-2 font-normal text-gray-500">Photos can't be changed after a listing is created.</p>
              </>
            ) : (
              <>
                <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {previews.map((url, i) => (
                    <div key={url} className="relative aspect-[4/3] overflow-hidden rounded-lg bg-gray-100">
                      <img src={url} alt={`Photo ${i + 1}`} className="size-full object-cover" />
                      <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => setImages(images.filter((_, n) => n !== i))}
                        className="absolute top-1 right-1 rounded-full bg-black/60 p-1 text-white hover:bg-black/80 focus-visible:ring-2 focus-visible:ring-amber-400">
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                  {images.length < MAX_IMAGES && (
                    <label className="grid aspect-[4/3] cursor-pointer place-items-center rounded-lg border-2 border-dashed border-gray-300 text-gray-500 hover:border-amber-400 hover:text-amber-600 has-focus-visible:ring-2 has-focus-visible:ring-amber-400">
                      <span className="flex flex-col items-center gap-1 text-xs"><ImagePlus size={20} />Add</span>
                      <input type="file" accept="image/*" multiple className="sr-only" aria-label="Add photos"
                        onChange={e => { addImages(e.target.files); e.target.value = ""; }} />
                    </label>
                  )}
                </div>
                <p className="mt-2 font-normal text-gray-500">Up to {MAX_IMAGES} photos, 5 MB each. The first photo is used as the cover.</p>
                {imageError && <p role="alert" className="mt-1 font-normal text-red-700">{imageError}</p>}
              </>
            )}
          </div>
        </fieldset>

        {error && <p role="alert" className="mt-4 text-red-700">{error}</p>}
        <div className="mt-5 flex flex-wrap justify-end gap-3 border-t border-gray-100 pt-4">
          <Button size="sm" variant="outline" disabled={busy} onClick={onClose}>Cancel</Button>
          <Button size="sm" type="submit" disabled={busy}>
            {busy ? (editing ? "Saving..." : images.length ? "Uploading..." : "Submitting...") : editing ? "Save changes" : "Submit for review"}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
