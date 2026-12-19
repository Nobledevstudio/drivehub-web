import { SaveVehicle } from "./VehicleTools";
import { MapPin, Star } from "lucide-react"
import { Link } from "react-router-dom"
import type { CarItem } from "../data/carData"
import { buttonClasses } from "./ui/buttonStyles"


const Car = ({ car }: { car: CarItem }) => {


    return (
        <article className="relative">
        <SaveVehicle id={car._id} />
        <Link to={`/car/${car._id}`}>
            <div className="bg-white border border-gray-100 rounded-2xl hover:shadow-lg transition">

                <div className="relative h-28 sm:h-40 md:h-45 w-full overflow-hidden rounded-xl">

                    {/* IMAGE */}
                    <img
                        className="w-full h-full object-cover"
                        loading="lazy"
                        src={car.images?.[0]?.url || "https://placehold.co/600x400"}
                        alt={`${car.brand} ${car.model ?? ""}`.trim()}
                    />
                    {/* BADGES + WISHLIST */}
                    <div className="absolute top-3 left-3 right-3 flex justify-between items-center">

                        {/* LEFT BADGES */}
                        <div className="flex gap-2">
                            {car.listingType === "rent" && (
                                <span className="bg-brand text-on-brand text-xs font-bold px-2 py-1 rounded-full font-sans">
                                    {car.status === "rented" ? "Rented" : car.status === "reserved" ? "Reserved" : "For Rent"}
                                </span>
                            )}

                            {car.listingType === "buy" && (
                                <span className="bg-green-500 text-white text-xs font-bold px-2 py-1 rounded-full font-sans">
                                    For Sale
                                </span>
                            )}
                        </div>



                    </div>

                </div>

                {/* DETAILS SECTION */}
                <div className="px-4 py-3">
                    {/* TITLE */}
                    <h3 className="text-sm md:text-base lg:text-lg font-bold text-gray-800 font-heading truncate" title={`${car.brand} ${car.model ?? ""}`.trim()}>
                        {car.brand} {car.model}
                    </h3>

                    {/* META INFO */}
                    <div className="flex gap-2 text-gray-400 text-sm mt-1 font-sans">
                        <p className="capitalize">{car.transmission}</p>
                        <span>•</span>
                        <p className="capitalize">{car.fuel}</p>
                    </div>

                    {/* LOCATION + RATING */}
                    <div className="flex items-center justify-between mt-2 text-sm text-gray-500">

                        <div className="flex items-center gap-1 min-w-0">
                            <MapPin className="w-4 h-4 shrink-0" />
                            <span className="truncate">{car.location}</span>
                        </div>

                        <div className="flex items-center gap-1">
                            <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                            <span>{car.rating}</span>
                        </div>

                    </div>

                    {/* PRICE SECTION */}
                    <div className="mt-4 flex flex-col md:flex-row sm:items-center sm:justify-between gap-4">

                        <div className="space-y-1">

                            {car.listingType === "rent" && !!car.pricing?.rent && (
                                <p className="text-base font-bold text-gray-800 font-sans">
                                    ₦{car.pricing.rent.toLocaleString()}
                                    <span className="text-sm font-normal text-gray-500">
                                        /day
                                    </span>
                                </p>
                            )}

                            {car.listingType === "buy" && !!car.pricing?.buy && (
                                <p className="text-base font-bold text-gray-800 font-sans">
                                    ₦{car.pricing.buy.toLocaleString()}
                                </p>
                            )}

                        </div>
                        {/* BUTTON */}
                        {/* Styled as a button; the whole card is the link, so no nested control. */}
                        <span
                            className={buttonClasses({ size: "compact", fullWidth: true, className: "md:w-auto whitespace-nowrap" })}>
                            View Details
                        </span>

                    </div>
                </div>
            </div>
        </Link>
        </article>
    )
}

export default Car
