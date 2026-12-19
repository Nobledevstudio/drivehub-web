import { useState, type ReactNode } from "react";
import { Link, Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Calendar, Car, ClipboardCheck, Fuel, Lock, MapPin, Settings, ShieldCheck, Store, Users } from "lucide-react";
import Button from "../components/ui/Button";
import BookingDate from "../components/BookingDate";
import CarLoadFallback from "../components/CarLoadFallback";
import { BookingSkeleton } from "../components/CarFlowSkeletons";
import { useCar } from "../hooks/useCar";
import { capitalize, formatNaira } from "../utils/carFilters";
import { hasRentalCalendar, overlapsRental, rentalDays, type RentalDraft } from "../utils/rental";

/** "2027-01-12" → "12 Jan 2027", read as a calendar day so it never shifts by timezone. */
const day = (value: string) => new Date(value + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const plural = (days: number) => days + (days === 1 ? " day" : " days");

function Section({ step, title, hint, children }: { step: number; title: string; hint?: string; children: ReactNode }) {
    return (
        <section className="border-t border-gray-200 p-5 first:border-t-0 sm:p-6" aria-labelledby={`booking-step-${step}`}>
            <div className="mb-4 flex items-start gap-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-amber-50 text-sm font-semibold text-brand-text">{step}</span>
                <div>
                    <h2 id={`booking-step-${step}`} className="font-semibold text-gray-900">{title}</h2>
                    {hint && <p className="mt-0.5 text-sm text-gray-500">{hint}</p>}
                </div>
            </div>
            {children}
        </section>
    );
}

const CarBooking = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const [draft, setDraft] = useState<RentalDraft>(location.state?.draft ?? {
        startDate: "", endDate: "", note: "", insurance: false, pickup: "",
    });
    const [customPickup, setCustomPickup] = useState(Boolean(draft.pickup));
    const { car, state, reload } = useCar(id);

    if (state !== "ready" || !car) {
        return <CarLoadFallback state={state === "ready" ? "not-found" : state} onRetry={reload} skeleton={<BookingSkeleton />} />;
    }

    const rate = car.pricing?.rent ?? 0;
    if ((car.status !== "available" && !hasRentalCalendar(car)) || car.listingType !== "rent" || rate <= 0) {
        return <Navigate to={`/car/${id}`} replace />;
    }

    const title = `${car.brand} ${car.model ?? ""}`.trim();
    const days = rentalDays(draft.startDate, draft.endDate);
    const conflict = days > 0 && overlapsRental(car, draft);
    const subtotal = days && !conflict ? formatNaira(rate * days) : null;
    const dealerName = typeof car.dealer === "object" && car.dealer ? car.dealer.name : undefined;
    const image = car.images?.find(item => item?.url)?.url;
    const specs = [
        { label: "Year", value: car.year, Icon: Calendar },
        { label: "Fuel", value: car.fuel && capitalize(car.fuel), Icon: Fuel },
        { label: "Transmission", value: car.transmission && capitalize(car.transmission), Icon: Settings },
        { label: "Seats", value: car.seats && `${car.seats} seats`, Icon: Users },
    ].filter(spec => spec.value);
    const review = () => navigate(`/car/${id}/book/checkout`, { state: { draft: { ...draft, pickup: draft.pickup.trim() }, rate, carId: id } });
    const radio = "flex cursor-pointer items-start gap-3 rounded-lg border border-gray-200 p-3 text-sm has-checked:border-amber-500 has-checked:bg-amber-50 has-focus-visible:ring-2 has-focus-visible:ring-amber-400";

    return (
        <section className="mx-auto max-w-7xl px-4 pt-8 pb-32 lg:pb-12">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <Link to={`/car/${id}`} className="inline-flex items-center gap-2 rounded-md text-sm font-medium text-gray-600 hover:text-gray-900 focus-visible:ring-2 focus-visible:ring-amber-400">
                    <ArrowLeft size={16} /><span className="wrap-anywhere">Back to {title}</span>
                </Link>
                <ol className="flex items-center gap-2 text-sm" aria-label="Booking steps">
                    <li aria-current="step" className="flex items-center gap-2 font-semibold text-gray-900">
                        <span className="grid size-6 place-items-center rounded-full bg-brand text-xs text-on-brand">1</span>Trip details
                    </li>
                    <li aria-hidden="true" className="h-px w-6 bg-gray-300" />
                    <li className="flex items-center gap-2 text-gray-500">
                        <span className="grid size-6 place-items-center rounded-full border border-gray-300 text-xs">2</span>Review
                    </li>
                </ol>
            </div>

            <h1 className="mt-6 font-heading text-3xl font-bold">Book your rental</h1>
            <p className="mt-1 text-gray-500">Choose your dates and pickup. The dealer confirms your request before anything is charged.</p>

            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="min-w-0 lg:col-span-2">
                    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
                        {/* Vehicle */}
                        <div className="flex flex-col gap-4 bg-gray-50 p-5 sm:flex-row sm:items-center sm:p-6">
                            <div className="relative grid aspect-16/10 w-full shrink-0 place-items-center overflow-hidden rounded-xl bg-gray-100 text-gray-400 sm:w-44">
                                <Car size={32} />
                                {image && <img src={image} alt={title} className="absolute inset-0 size-full object-cover" onError={e => { e.currentTarget.hidden = true; }} />}
                            </div>
                            <div className="min-w-0 flex-1">
                                <h2 className="font-heading text-xl font-semibold wrap-anywhere">{title}</h2>
                                {dealerName && <p className="mt-1 flex items-center gap-1.5 text-sm text-gray-500"><Store size={14} />Listed by {dealerName}</p>}
                                {specs.length > 0 && (
                                    <ul className="mt-3 flex flex-wrap gap-2 text-xs text-gray-700">
                                        {specs.map(({ label, value, Icon }) => (
                                            <li key={label} className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 ring-1 ring-gray-200">
                                                <Icon size={13} className="text-gray-500" aria-hidden="true" /><span className="sr-only">{label}: </span>{value}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                            <p className="shrink-0 text-xl font-semibold text-brand-text sm:text-right">
                                {formatNaira(rate)}<span className="text-sm font-normal text-gray-600"> / day</span>
                            </p>
                        </div>

                        <Section step={1} title="When do you need it?" hint="Rentals run from the start date up to the end date. The end date isn't charged.">
                            {car.rentalPeriods?.length && <div className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-950">
                                <strong>Unavailable dates</strong>
                                <ul>{car.rentalPeriods.map(({start, end}, i) =>
                                    <li key={i}>{day(start)} until {day(end)} (return day excluded)</li>)}</ul>
                            </div>}
                            <BookingDate start={draft.startDate} end={draft.endDate} onChange={(startDate, endDate) => setDraft({ ...draft, startDate, endDate })} />
                            {conflict && <p role="alert" className="mt-2 text-sm text-red-700">These dates overlap another booking. Choose different dates.</p>}
                        </Section>

                        <Section step={2} title="Pickup">
                            <fieldset className="grid gap-3 sm:grid-cols-2">
                                <legend className="sr-only">Pickup point</legend>
                                <label className={radio}>
                                    <input type="radio" name="pickup" checked={!customPickup} className="mt-0.5 accent-amber-500"
                                        onChange={() => { setCustomPickup(false); setDraft({ ...draft, pickup: "" }); }} />
                                    <span><span className="block font-medium text-gray-900">Dealer location</span>
                                        <span className="mt-0.5 flex items-center gap-1 text-gray-500"><MapPin size={14} />{car.location || "Shared by the dealer"}</span></span>
                                </label>
                                <label className={radio}>
                                    <input type="radio" name="pickup" checked={customPickup} className="mt-0.5 accent-amber-500" onChange={() => setCustomPickup(true)} />
                                    <span><span className="block font-medium text-gray-900">Request another point</span>
                                        <span className="mt-0.5 block text-gray-500">The dealer confirms if they can meet you there</span></span>
                                </label>
                            </fieldset>
                            {customPickup && (
                                <label className="mt-3 block text-sm font-medium text-gray-700">Pickup address
                                    <input type="text" value={draft.pickup} maxLength={120} autoFocus placeholder="e.g. Murtala Muhammed Airport, Lagos"
                                        onChange={e => setDraft({ ...draft, pickup: e.target.value })}
                                        className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 font-normal outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100" />
                                    <span className="mt-1 block text-xs font-normal text-gray-500">Leave blank to use the dealer location.</span>
                                </label>
                            )}
                        </Section>

                        <Section step={3} title="Extras" hint="Optional">
                            <div className="grid gap-4">
                                <label className="block text-sm font-medium text-gray-700">Note to dealer
                                    <textarea value={draft.note} maxLength={500} rows={3} placeholder="Anything the dealer should know, such as pickup time"
                                        onChange={e => setDraft({ ...draft, note: e.target.value })}
                                        className="mt-1 block w-full resize-y rounded-lg border border-gray-300 px-3 py-2.5 font-normal outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100" />
                                    <span className="mt-1 block text-right text-xs font-normal text-gray-400">{draft.note.length}/500</span>
                                </label>
                                <label className={radio}>
                                    <input type="checkbox" checked={draft.insurance} onChange={e => setDraft({ ...draft, insurance: e.target.checked })} className="mt-0.5 size-4 accent-amber-500" />
                                    <span><span className="flex items-center gap-1.5 font-medium text-gray-900"><ShieldCheck size={16} className="text-amber-600" />Request an insurance quote</span>
                                        <span className="mt-0.5 block text-gray-500">The dealer confirms the cost separately. It isn't included in the subtotal.</span></span>
                                </label>
                            </div>
                        </Section>
                    </div>
                </div>

                {/* Summary */}
                <aside className="h-fit lg:sticky lg:top-6" aria-labelledby="booking-summary">
                    <div className="space-y-5 rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
                        <h2 id="booking-summary" className="font-heading text-lg font-semibold">Booking summary</h2>
                        <dl className="space-y-3 text-sm">
                            <div className="flex justify-between gap-4"><dt className="text-gray-500">Pick up</dt><dd className="text-right font-medium">{draft.startDate ? day(draft.startDate) : "Choose a date"}</dd></div>
                            <div className="flex justify-between gap-4"><dt className="text-gray-500">Return</dt><dd className="text-right font-medium">{draft.endDate ? day(draft.endDate) : "Choose a date"}</dd></div>
                            <div className="flex justify-between gap-4"><dt className="text-gray-500">Where</dt><dd className="text-right font-medium wrap-anywhere">{draft.pickup.trim() || car.location || "Dealer location"}</dd></div>
                            {draft.insurance && <div className="flex justify-between gap-4"><dt className="text-gray-500">Insurance</dt><dd className="text-right font-medium">Quote requested</dd></div>}
                        </dl>
                        <div className="space-y-2 border-t border-gray-200 pt-4 text-sm">
                            <div className="flex justify-between gap-4 text-gray-600">
                                <span>{formatNaira(rate)} × {days ? plural(days) : "days"}</span>
                                <span className="tabular-nums">{subtotal ?? "—"}</span>
                            </div>
                            <div className="flex items-baseline justify-between gap-4 pt-1">
                                <span className="font-semibold text-gray-900">Rental subtotal</span>
                                <span className="text-2xl font-bold tabular-nums text-gray-950 wrap-anywhere">{subtotal ?? "—"}</span>
                            </div>
                            {!days && <p className="text-gray-500">Choose your dates to see the subtotal.</p>}
                        </div>
                        <Button fullWidth disabled={!days || conflict} onClick={review}>Review booking <ArrowRight className="size-4" /></Button>
                        <ul className="space-y-2 border-t border-gray-200 pt-4 text-sm text-gray-600">
                            <li className="flex gap-2"><Lock size={16} className="mt-0.5 shrink-0 text-gray-400" />You won't be charged now</li>
                            <li className="flex gap-2"><ClipboardCheck size={16} className="mt-0.5 shrink-0 text-gray-400" />The dealer reviews and confirms your request</li>
                            <li className="flex gap-2"><ShieldCheck size={16} className="mt-0.5 shrink-0 text-gray-400" />Insurance and other fees aren't included</li>
                        </ul>
                    </div>
                </aside>
            </div>

            {/* Mobile action bar, matching the car details page */}
            <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-gray-200 bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
                <div className="min-w-0">
                    <p className="truncate text-base font-bold tabular-nums">{subtotal ?? `${formatNaira(rate)} / day`}</p>
                    <p className="text-xs text-gray-500">{days ? plural(days) : "Choose your dates"}</p>
                </div>
                <Button size="sm" disabled={!days || conflict} onClick={review}>Review <ArrowRight className="size-4" /></Button>
            </div>
        </section>
    );
};

export default CarBooking;
