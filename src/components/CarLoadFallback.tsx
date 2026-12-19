import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import Button from "./ui/Button";
import { buttonClasses } from "./ui/buttonStyles";
import type { CarLoadState } from "../hooks/useCar";
import { Bone, LoadingRegion } from "./common/PageSkeletons";

interface CarLoadFallbackProps {
  state: Exclude<CarLoadState, "ready">;
  onRetry: () => void;
  /** Page-specific loading placeholder. Defaults to the car details layout. */
  skeleton?: ReactNode;
}

/** Loading skeleton, not-found and error panels for pages that load one vehicle. */
const CarLoadFallback = ({ state, onRetry, skeleton }: CarLoadFallbackProps) => {
  if (state === "loading" && skeleton) return <>{skeleton}</>;
  if (state === "loading") {
    // Mirrors CarDetails: gallery with thumbnails, then title, price and status, specs, dealer line,
    // description and the two actions.
    return (
      <section className="max-w-7xl mx-auto px-4 pt-10 pb-28 sm:pb-10">
        <LoadingRegion label="Loading vehicle details" className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-4">
            <Bone className="aspect-video w-full rounded-xl" />
            <div className="grid grid-cols-4 gap-2">
              {Array.from({ length: 4 }).map((_, i) => <Bone key={i} className="aspect-video w-full" />)}
            </div>
          </div>
          <div className="space-y-6 min-w-0">
            <div>
              <Bone className="h-9 w-2/3" />
              <Bone className="mt-3 h-4 w-1/3" />
            </div>
            <div className="flex items-center justify-between gap-3">
              <Bone className="h-8 w-40" />
              <Bone className="h-7 w-24 rounded-full" />
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="border border-gray-200 rounded-lg p-3 flex items-center gap-2">
                  <Bone className="size-4 shrink-0" />
                  <div className="flex-1 space-y-1.5">
                    <Bone className="h-3 w-1/2" />
                    <Bone className="h-4 w-3/4" />
                  </div>
                </div>
              ))}
            </div>
            <Bone className="h-4 w-1/2" />
            <div className="border-t border-gray-200 pt-5 space-y-2">
              <Bone className="mb-3 h-6 w-32" />
              <Bone className="h-4 w-full" />
              <Bone className="h-4 w-full" />
              <Bone className="h-4 w-2/3" />
            </div>
            <div className="flex gap-2">
              <Bone className="h-10 flex-1 rounded-lg" />
              <Bone className="h-10 flex-1 rounded-lg" />
            </div>
          </div>
        </LoadingRegion>
      </section>
    );
  }

  const notFound = state === "not-found";

  return (
    <section className="max-w-7xl mx-auto px-4 py-20">
      <div role="alert" className="max-w-lg mx-auto text-center border border-dashed border-gray-200 rounded-2xl p-10">
        <h1 className="text-2xl font-bold font-heading text-gray-900">
          {notFound ? "Car not found" : "Something went wrong"}
        </h1>
        <p className="text-gray-500 mt-2 mb-6">
          {notFound
            ? "This listing may have been removed or the link is incorrect."
            : "We couldn't load this vehicle. Check your connection and try again."}
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          {!notFound && <Button onClick={onRetry}>Try again</Button>}
          <Link to="/listings" className={buttonClasses({ variant: notFound ? "primary" : "neutral" })}>
            Browse all cars
          </Link>
        </div>
      </div>
    </section>
  );
};

export default CarLoadFallback;
