import { Link } from "react-router-dom";
import Button from "./ui/Button";
import { buttonClasses } from "./ui/buttonStyles";
import type { CarLoadState } from "../hooks/useCar";

interface CarLoadFallbackProps {
  state: Exclude<CarLoadState, "ready">;
  onRetry: () => void;
}

/** Loading skeleton, not-found and error panels for pages that load one vehicle. */
const CarLoadFallback = ({ state, onRetry }: CarLoadFallbackProps) => {
  if (state === "loading") {
    return (
      <section className="max-w-7xl mx-auto px-4 py-10" aria-busy="true">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-pulse">
          <div className="aspect-video bg-gray-100 rounded-xl" />
          <div className="space-y-4">
            <div className="h-8 w-2/3 bg-gray-100 rounded" />
            <div className="h-4 w-1/3 bg-gray-100 rounded" />
            <div className="h-7 w-1/4 bg-gray-100 rounded" />
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-14 bg-gray-100 rounded-lg" />
              ))}
            </div>
          </div>
        </div>
        <span className="sr-only">Loading vehicle details…</span>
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
