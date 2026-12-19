import { useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, MapPin, ShieldCheck } from "lucide-react";
import { api } from "../services/api";
import { useCar } from "../hooks/useCar";
import type { CarItem } from "../data/carData";
import { formatNaira } from "../utils/carFilters";
import Button from "../components/ui/Button";
import CarLoadFallback from "../components/CarLoadFallback";
import { InspectionFormSkeleton, InspectionSkeleton } from "../components/CarFlowSkeletons";
import { LoadingRegion } from "../components/common/PageSkeletons";
import CarImageGallery from "../components/CarImageGallery";

const field = "mt-1 block min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2 font-normal focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-300";
const slots = Array.from({ length: 48 }, (_, i) =>
  String(Math.floor(i / 2)).padStart(2, "0") + (i % 2 ? ":30" : ":00"));
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const display = new Intl.DateTimeFormat(undefined, {
  weekday: "short", day: "numeric", month: "short", year: "numeric",
  hour: "numeric", minute: "2-digit", timeZoneName: "short",
});

interface OpenInspection {
  scheduledAt: string;
  status: "pending" | "confirmed";
  location: string;
}

function InspectionForm({car}: {car: CarItem}) {
  const navigate = useNavigate();
  const [existing, setExisting] = useState<OpenInspection | null>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [location, setLocation] = useState(car.location || "");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const controller = new AbortController();
    api.get("/vehicle-requests/inspection/" + car._id, {signal:controller.signal, timeout:15000})
      .then(({data}) => {
        if (data.data === undefined) throw new Error("Missing inspection result");
        if (!controller.signal.aborted) setExisting(data.data);
      }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    return () => { controller.abort(); window.clearInterval(timer); };
  }, [car._id, attempt]);

  const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const times = slots.filter(slot => {
    const instant = new Date(date + "T" + slot);
    return instant > now && instant.toTimeString().slice(0, 5) === slot;
  });
  const appointment = times.includes(time) ? new Date(date + "T" + time) : null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (!appointment || appointment <= new Date()) return setError("Choose a future time.");
    if (!location.trim()) return setError("Enter a preferred location.");
    const method = new FormData(event.currentTarget).get("method");
    setBusy(true);
    setError("");
    try {
      await api.post("/vehicle-requests", {
        carId: car._id, kind: "inspection", scheduledAt: appointment.toISOString(),
        location: location.trim(), method, notes: notes.trim(),
      }, {timeout:15000});
      toast.success("Inspection requested. Awaiting dealer confirmation.");
      navigate("/customer/inspections", {replace:true});
    } catch (err) {
      const response = axios.isAxiosError(err) ? err.response : undefined;
      setError(response?.data?.message || "Could not verify submission. Check Vehicle Requests before retrying.");
      setBusy(false);
      if (response?.status === 409) setAttempt(n => n + 1);
    }
  }

  const inbox = <Link className="font-semibold underline" to="/customer/inspections">View vehicle requests</Link>;
  if (failed) return <div role="alert" className="space-y-3">
    <p>Could not check your existing requests.</p>
    <Button size="sm" onClick={() => {setFailed(false); setAttempt(n => n + 1);}}>Retry</Button>
  </div>;
  if (existing === undefined) return <LoadingRegion label="Checking inspection requests"><InspectionFormSkeleton/></LoadingRegion>;
  if (existing) return <div className="space-y-4">
    <h2 className="font-heading text-xl font-semibold">Inspection {existing.status}</h2>
    <p>You already have an open request for this vehicle.</p>
    <div className="rounded-xl bg-amber-50 p-4 font-medium">{display.format(new Date(existing.scheduledAt))}<br/>{existing.location}</div>
    {inbox}
  </div>;
  if (car.listingType !== "buy" || car.status !== "available") return <p>Inspections are only available for vehicles currently for sale.</p>;

  return <form onSubmit={submit} className="space-y-5 text-sm">
    <div className="flex items-center gap-3">
      <CalendarDays className="size-11 shrink-0 rounded-full bg-amber-50 p-2.5 text-amber-600"/>
      <div><h2 className="font-heading text-xl font-bold">Preferred appointment</h2>
        <p className="text-gray-600">Times shown in {zone}.</p></div>
    </div>
    <fieldset disabled={busy} className="min-w-0 space-y-4 font-medium">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="min-w-0">Preferred date
          <input className={field} type="date" required min={today} value={date} onChange={e => {
            setDate(e.target.value); setTime(""); setError("");
          }}/>
        </label>
        <label className="min-w-0">Preferred time
          <select required className={field} value={appointment ? time : ""} disabled={!times.length} onChange={e => {
            setTime(e.target.value); setError("");
          }}>
            <option value="">{date ? "Select time" : "Choose a date first"}</option>
            {times.map(slot => <option key={slot} value={slot}>{new Date(date + "T" + slot).toLocaleTimeString([], {hour:"numeric",minute:"2-digit"})}</option>)}
          </select>
        </label>
      </div>
      {date && !times.length && <p role="status">No future times on this date. Choose a later day.</p>}
      <label className="block">Inspection type (optional)
        <select className={field} name="method">
          <option value="">No preference</option>
          <option value="on-site">At the dealership</option>
          <option value="home">Home inspection</option>
          <option value="virtual">Virtual inspection</option>
          <option value="third-party">Third-party inspection centre</option>
          <option value="self">Self inspection</option>
        </select>
      </label>
      <label className="block">Preferred location
        <input className={field} required maxLength={120} value={location} placeholder="City or meeting area" onChange={e => setLocation(e.target.value)}/>
      </label>
      <label className="block">Notes for the dealer (optional)
        <textarea rows={3} className={field} maxLength={500} value={notes} placeholder="Anything you’d like to check during the inspection?" onChange={e => setNotes(e.target.value)}/>
        <span className="block text-right text-xs font-normal text-gray-500">{notes.length}/500</span>
      </label>
    </fieldset>
    <div className="rounded-xl bg-amber-50 p-4" aria-live="polite">
      <p className="font-semibold">{appointment ? display.format(appointment) : "Awaiting your date and time"}</p>
      <p className="mt-1 text-gray-700">The dealer must confirm your appointment. Sending a request does not reserve the vehicle.</p>
    </div>
    {error && <div role="alert" className="text-red-700">{error} {inbox}</div>}
    <div className="flex flex-wrap gap-3">
      <Button disabled={busy} variant="neutral" onClick={() => navigate("/car/" + car._id)}>Cancel</Button>
      <Button className="flex-1" disabled={busy || !appointment || !location.trim()} type="submit">{busy ? "Sending…" : "Request inspection"}</Button>
    </div>
    <p className="flex items-center gap-2 text-xs text-gray-600"><ShieldCheck size={18} className="shrink-0"/>Your name and email will be shared with the dealer.</p>
  </form>;
}

export default function CarInspection() {
  const {id} = useParams();
  const {car, state, reload} = useCar(id);
  if (state !== "ready" || !car) return <CarLoadFallback state={state === "ready" ? "not-found" : state} onRetry={reload} skeleton={<InspectionSkeleton/>}/>;
  return <section className="mx-auto max-w-7xl space-y-5 px-4 py-6 wrap-anywhere sm:py-10">
    <Link className="inline-flex items-center gap-2 text-sm hover:underline" to={"/car/" + car._id}><ArrowLeft size={16}/>Back to vehicle</Link>
    <h1 className="font-heading text-2xl font-bold sm:text-3xl">Request inspection</h1>
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <div className="min-w-0 space-y-4">
        <CarImageGallery key={car._id} car={car}/>
        <div className="space-y-3 rounded-xl border border-gray-200 p-5 shadow-sm">
          <h2 className="font-heading text-xl font-bold">{car.year} {car.brand} {car.model}</h2>
          <p className="font-semibold">{car.pricing?.buy ? formatNaira(car.pricing.buy) : "Price on request"}</p>
          <p className="text-sm capitalize text-gray-600">{[car.fuel, car.transmission].filter(Boolean).join(" · ")}</p>
          <div className="flex flex-wrap items-center gap-2 border-t border-gray-100 pt-3 font-medium">
            {car.dealer?.name}
            {car.dealer?.verified && <span className="rounded-full bg-green-100 px-3 py-1 text-xs text-green-800">Verified dealer</span>}
          </div>
          <p className="flex items-center gap-2 text-sm text-gray-600"><MapPin size={16}/>{car.location}</p>
        </div>
      </div>
      <div className="min-w-0 rounded-xl border border-gray-200 p-4 shadow-sm sm:p-6">
        <InspectionForm car={car} key={car._id}/>
      </div>
    </div>
  </section>;
}
