import { SaveVehicle } from "./VehicleTools";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { CarItem } from "../data/carData";

interface CarImageGalleryProps {
  car: CarItem
}

const PLACEHOLDER = "https://placehold.co/600x400?text=No+image";

const arrowClass =
  "absolute top-1/2 -translate-y-1/2 z-10 flex items-center justify-center w-10 h-10 rounded-full bg-white text-black shadow-sm cursor-pointer hover:bg-gray-200 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400";

/** Render with key={car._id} so the selection resets when the car changes. */
const CarImageGallery = ({ car }: CarImageGalleryProps) => {
  const images = (car.images ?? []).filter((image) => image?.url);
  const [index, setIndex] = useState(0);
  const title = `${car.brand} ${car.model ?? ""}`.trim();
  const hasMany = images.length > 1;
  const current = images[index] ?? images[0];

  const step = (delta: number) =>
    setIndex((prev) => (prev + delta + images.length) % images.length);

  return (
    <div className="space-y-4">

      {/* IMAGE WRAPPER */}
      <div className="relative aspect-video bg-gray-100 border border-gray-200 rounded-xl overflow-hidden">

        {/* Badges */}
        <div className="absolute top-3 left-3 flex gap-2 z-10">
          {car.listingType === "rent" && (
            <span className="bg-brand text-on-brand text-xs px-3 py-1 rounded-full font-medium">
              Rent
            </span>
          )}

          {car.listingType === "buy" && (
            <span className="bg-green-500 text-white text-xs px-3 py-1 rounded-full font-medium">
              Sale
            </span>
          )}
        </div>

        <SaveVehicle id={car._id} resume />

        {/* Arrows */}
        {hasMany && (
          <>
            <button type="button" aria-label="Previous image" onClick={() => step(-1)} className={`${arrowClass} left-3`}>
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button type="button" aria-label="Next image" onClick={() => step(1)} className={`${arrowClass} right-3`}>
              <ChevronRight className="w-6 h-6" />
            </button>
          </>
        )}

        {/* Main Image */}
        <img
          className="w-full h-full object-cover"
          src={current?.url || PLACEHOLDER}
          alt={hasMany ? `${title}, image ${index + 1} of ${images.length}` : title}
        />
      </div>

      {/* THUMBNAILS */}
      {hasMany && (
        <div className="grid grid-cols-4 gap-2">
          {images.map((image, i) => (
            <button
              key={image.public_id || image.url}
              type="button"
              aria-label={`Show image ${i + 1} of ${images.length}`}
              aria-current={i === index}
              onClick={() => setIndex(i)}
              className={`rounded-md overflow-hidden border-2 cursor-pointer transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${i === index ? "border-brand" : "border-gray-200 hover:opacity-80"}`}>
              <img className="w-full aspect-video object-cover" src={image.url} alt="" />
            </button>
          ))}
        </div>
      )}

    </div>
  );
}

export default CarImageGallery;
