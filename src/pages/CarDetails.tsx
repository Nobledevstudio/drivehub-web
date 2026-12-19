import { ReportVehicle } from "../components/VehicleTools";
import { useSessionUser } from "../services/authServices";
import { buttonClasses } from "../components/ui/buttonStyles";
import Button from "../components/ui/Button";
import { Link, useParams } from "react-router-dom"
import { useEffect, useMemo } from "react";
import { Palette, Calendar, Fuel, Settings, Users, Snowflake, MapPin, Store, } from "lucide-react";
import type { CarItem } from "../data/carData";
import Car from "../components/Car";
import CarImageGallery from "../components/CarImageGallery";
import CarLoadFallback from "../components/CarLoadFallback";
import CarGridSkeleton from "../components/CarGridSkeleton";
import { useCar, useCarSearch } from "../hooks/useCar";
import { capitalize, formatNaira } from "../utils/carFilters";

const RELATED_LIMIT = 3;

import { hasRentalCalendar } from "../utils/rental";
const statusLabels: Record<CarItem["status"], string> = {
    available: "Available",
    reserved: "Reserved",
    rented: "Currently rented",
    sold: "Sold",
};

const CarDetails = () => {

    const user = useSessionUser();
    const { id = "" } = useParams();

    const { car, state, reload } = useCar(id);
    // Related cars: same brand first, topped up with the same body type. If these requests
    // fail, the section shows its empty state and the rest of the page still works.
    const limit = String(RELATED_LIMIT);
    const sameBrand = useCarSearch(car ? { brand: car.brand, exclude: car._id, limit } : null);
    const sameType = useCarSearch(car?.type ? { type: car.type, exclude: car._id, limit } : null);
    const relatedCars = useMemo(() => {
        const seen = new Set<string>();
        return [...sameBrand.cars, ...sameType.cars]
            .filter((item) => !seen.has(item._id) && !!seen.add(item._id))
            .slice(0, RELATED_LIMIT);
    }, [sameBrand.cars, sameType.cars]);
    // A search counts as loading until its first response, so the empty state never flashes first.
    const pending = (search: typeof sameBrand, enabled: boolean) =>
        enabled && (search.loading || (!search.pagination && !search.error));
    const relatedLoading = pending(sameBrand, !!car) || pending(sameType, !!car?.type);

    useEffect(() => {
        window.scrollTo(0, 0);
    }, [id]);

    if (state !== "ready" || !car) {
        return <CarLoadFallback state={state === "ready" ? "not-found" : state} onRetry={reload} />;
    }

    const title = `${car.brand} ${car.model ?? ""}`.trim();
    const isRent = car.listingType === "rent";
    const isAvailable = car.status === "available";
    const customer = !user || user.role === "customer";
    const price = isRent ? car.pricing?.rent : car.pricing?.buy;
    const similar = "/listings?brand=" + encodeURIComponent(car.brand);
    const dealerName = typeof car.dealer === "object" && car.dealer ? car.dealer.name : undefined;

    const specs = [
        { label: "Year", value: car.year, Icon: Calendar },
        { label: "Fuel", value: car.fuel ? capitalize(car.fuel) : undefined, Icon: Fuel },
        { label: "Transmission", value: car.transmission ? capitalize(car.transmission) : undefined, Icon: Settings },
        { label: "Seats", value: car.seats, Icon: Users },
        { label: "AC", value: car.airConditioning === undefined ? undefined : car.airConditioning ? "Yes" : "No", Icon: Snowflake },
        { label: "Color", value: car.color ? capitalize(car.color) : undefined, Icon: Palette },
    ];

    return (
        <section className="max-w-7xl mx-auto px-4 pt-10 pb-28 sm:pb-10">

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

                <CarImageGallery key={car._id} car={car} />

                {/* RIGHT: DETAILS */}
                <div className="space-y-6 min-w-0">

                    <div>
                        <h1 className="text-3xl font-bold font-heading break-words">
                            {title}
                        </h1>

                        <p className="text-gray-500 mt-2">
                            {[car.type, car.year].filter(Boolean).join(" • ")}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-2xl font-semibold text-brand-text wrap-anywhere">
                            {price != null && price > 0 ? formatNaira(price) : "Price on request"}
                            {isRent && !!price && <span className="text-sm font-normal text-gray-600"> / day</span>}
                        </p>
                        <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium ${isAvailable ? "bg-green-50 text-green-800" : "bg-gray-100 text-gray-700"}`}>
                            <span className="size-2 rounded-full bg-current" />{car.awaitingReturn ? "Awaiting return · Bookings paused" : statusLabels[car.status]}
                        </span>
                    </div>

                    <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                        {specs.map(({ label, value, Icon }) => (
                            <div key={label} className="border border-gray-200 rounded-lg p-3 flex items-center gap-2 hover:shadow-sm transition">
                                <Icon className="w-4 h-4 text-gray-500 shrink-0" />
                                <div className="min-w-0">
                                    <p className="text-gray-500 text-xs">{label}</p>
                                    <p className="font-medium truncate">{value ?? "—"}</p>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Location and dealer */}
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-gray-500">
                        {car.location && (
                            <span className="flex items-center gap-2">
                                <MapPin className="w-4 h-4 shrink-0" />
                                {car.location}
                            </span>
                        )}
                        {dealerName && (
                            <span className="flex items-center gap-2">
                                <Store className="w-4 h-4 shrink-0" />
                                Listed by <span className="font-medium text-gray-700">{dealerName}</span>
                            </span>
                        )}
                    </div>

                    {car.dealer?.verified && <span className="inline-flex rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-800">Verified Dealer</span>}

                    {/* Description */}
                    <div className="border-t border-gray-200 pt-5">
                        <h2 className="text-lg font-semibold mb-2 font-heading">
                            Description
                        </h2>

                        <p className="text-gray-600 text-sm leading-relaxed whitespace-pre-line">
                            {car.description?.trim() || "The dealer hasn't added a description yet."}
                        </p>
                    </div>

                    <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-gray-200 bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:static sm:z-auto sm:border-none sm:p-0">
                        {!customer ? (
                            <Link className={buttonClasses({ fullWidth: true })} to={user.role === "admin" ? "/admin/vehicles" : "/dealer/dashboard"}>
                                {user.role === "admin" ? "Manage Vehicles" : "Dealer Dashboard"}
                            </Link>
                        ) : <>
                            {(isAvailable || hasRentalCalendar(car)) && (!isRent || (price ?? 0) > 0) ? (
                                <Link className={buttonClasses({ size: "sm", className: "flex-1 text-center" })} to={`/car/${car._id}/${isRent ? "book" : "inspection"}`}>
                                    {hasRentalCalendar(car) ? "Check dates" : isRent ? "Book Now" : "Request Inspection"}
                                </Link>
                            ) : (
                                <Button size="sm" className="flex-1" disabled>
                                    {isAvailable ? "Rate unavailable" : statusLabels[car.status]}
                                </Button>
                            )}
                            <Link className={buttonClasses({ variant: "neutral", size: "sm", className: "flex-1 text-center" })}
                                to={car.status === "sold" ? similar : `/car/${car._id}/contact-dealer`}>
                                {car.status === "sold" ? "Browse Similar Cars" : "Contact Dealer"}
                            </Link>
                        </>}
                    </div>
                    {user?.role === "customer" && <ReportVehicle key={id} id={id} />}
                </div>

            </div>

            {/* RELATED CARS */}
            <div className="mt-16 border-t border-gray-200 pt-12">

                {/* HEADER */}
                <div className="flex items-end justify-between gap-4 mb-8">

                    <div>

                        <p className="text-sm text-brand-text font-medium mb-2 font-sans">
                            You may also like
                        </p>

                        <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 font-heading">
                            Related Cars
                        </h2>

                    </div>

                    <Link
                        to={`/listings?brand=${encodeURIComponent(car.brand)}`}
                        className="hidden sm:block text-sm font-medium text-brand-text hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400">
                        View all {car.brand} →
                    </Link>

                </div>

                {/* LOADING, then EMPTY STATE */}
                {relatedLoading && relatedCars.length === 0 ? (
                    <CarGridSkeleton count={RELATED_LIMIT} label="Loading related cars" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6" />
                ) : relatedCars.length === 0 ? (

                    <div className="border border-dashed border-gray-200 rounded-2xl p-10 text-center">

                        <p className="text-gray-500">
                            No related cars available right now.
                        </p>

                    </div>

                ) : (

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">

                        {relatedCars.map((related) => (
                            <Car
                                key={related._id}
                                car={related}
                            />
                        ))}

                    </div>

                )}

            </div>

        </section>
    )


}

export default CarDetails
