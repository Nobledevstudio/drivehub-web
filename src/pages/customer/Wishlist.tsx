import { useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { Car, Heart } from "lucide-react";
import { useSessionUser } from "../../services/authServices";
import { useWishlist } from "../../hooks/useCustomerRows";
import { SaveVehicle } from "../../components/VehicleTools";
import { carName, priceLabel } from "../../components/admin/vehicleList";
import Button from "../../components/ui/Button";
import { buttonClasses } from "../../components/ui/buttonStyles";
import { CardGridSkeleton, LoadingRegion } from "../../components/common/PageSkeletons";

export default function Wishlist({ preview = false }: { preview?: boolean }) {
  const { rows, failed, retry } = useWishlist();
  const user = useSessionUser();
  const [mode, setMode] = useState("all");
  const [available, setAvailable] = useState(false);
  const {search, setSearch} = useOutletContext<{search: string; setSearch: (s: string) => void}>();
  const query = search.trim().toLowerCase();
  const saved = rows?.filter(car => user?.wishlist?.includes(car._id));
  const matches = saved?.filter(car =>
    (mode === "all" || car.listingType === mode || car.listingType === "both") &&
    (!available || car.status === "available") &&
    [carName(car), car.location, car.year, car.status, car.listingType].join(" ").toLowerCase().includes(query)
  );

  return <section className="min-w-0 space-y-4">
    <header className="flex flex-wrap items-center justify-between gap-3">
      {preview ? <h2 className="font-heading text-xl font-bold">Wishlist {saved && `(${saved.length})`}</h2> :
        <div><h1 className="font-heading text-3xl font-bold">My Wishlist</h1>
          <p className="mt-1 text-gray-500" aria-live="polite">{saved && `${saved.length} saved · ${saved.filter(c => c.status === "available").length} available`}</p>
        </div>}
      {preview ? <Link className="text-sm font-semibold hover:underline" to="/customer/wishlist">View all →</Link> :
        <Link className={buttonClasses({size:"sm"})} to="/listings">Explore vehicles</Link>}
    </header>
    {!preview && !!saved?.length && <div className="flex flex-wrap items-center gap-4 rounded-xl border border-gray-200 p-3 text-sm shadow-sm">
      <select className="rounded-lg border border-gray-300 px-3 py-2" aria-label="Listing type" value={mode} onChange={e => setMode(e.target.value)}>
        <option value="all">All listings</option><option value="rent">For rent</option><option value="buy">For sale</option>
      </select>
      <label className="flex items-center gap-2"><input className="size-4 accent-amber-500" type="checkbox" checked={available} onChange={e => setAvailable(e.target.checked)}/>Available only</label>
      <span className="ml-auto text-gray-500">{matches?.length} shown</span>
    </div>}
    {failed ? <div role="alert">Could not load your wishlist. <Button variant="neutral" size="sm" onClick={retry}>Retry</Button></div> :
      !saved ? <LoadingRegion label="Loading saved vehicles"><CardGridSkeleton count={3}/></LoadingRegion> :
      !saved.length ? <div className="rounded-xl border border-gray-200 px-4 py-9 text-center">
        <Heart className="mx-auto mb-3 text-amber-500" size={32}/>
        <h3 className="font-heading text-lg font-bold">Save your favourites</h3>
        <p className="mb-4 mt-1 text-sm text-gray-500">Tap the heart on a vehicle to keep it here.</p>
        <Link to="/listings" className={buttonClasses({size:"sm",variant:"neutral"})}>Find a vehicle</Link>
      </div> : !matches?.length ? <div>No matching vehicles. <Button size="sm" variant="neutral" onClick={() => {
        setMode("all"); setAvailable(false); setSearch("");
      }}>Clear filters</Button></div> :
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {matches.slice(0, preview && !query ? 3 : undefined).map(car =>
          <article key={car._id} className="relative min-w-0 rounded-2xl border border-gray-200 shadow-sm transition-shadow hover:shadow-lg">
            <SaveVehicle id={car._id}/>
            <Link to={"/car/" + car._id} className="block rounded-2xl focus-visible:ring-2 focus-visible:ring-amber-500">
              <div className="relative grid h-44 place-items-center overflow-hidden rounded-t-2xl bg-gray-100">
                {car.images?.[0]?.url ? <img alt="" loading="lazy" src={car.images[0].url} className="absolute inset-0 size-full object-cover"/> : <Car className="text-gray-400" size={36}/>}
                <span className="absolute left-3 top-3 rounded-full bg-brand px-3 py-1 text-xs font-semibold text-on-brand">
                  {car.listingType === "both" ? "Rent or buy" : car.listingType === "rent" ? "For rent" : "For sale"}
                </span>
              </div>
              <div className="space-y-2 p-4 wrap-anywhere">
                <h3 className="font-heading text-lg font-bold">{carName(car)}</h3>
                <p className="text-sm text-gray-500">{[car.year, car.location].filter(Boolean).join(" · ")}</p>
                <p className="font-semibold">{priceLabel(car)}</p>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <span className={"rounded-full px-3 py-1 text-xs font-medium capitalize " + (car.status === "available" ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-700")}>{car.status}</span>
                  <span className="text-sm font-semibold">View details →</span>
                </div>
              </div>
            </Link>
          </article>)}
      </div>}
  </section>;
}
