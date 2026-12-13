/** Placeholder cards matching the Car card's footprint while vehicles load. */
const CarGridSkeleton = ({ count = 4 }: { count?: number }) => (
  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 animate-pulse" aria-busy="true">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="bg-white border border-gray-100 rounded-2xl">
        <div className="h-28 sm:h-40 md:h-45 bg-gray-100 rounded-xl" />
        <div className="px-4 py-3 space-y-2">
          <div className="h-4 w-2/3 bg-gray-100 rounded" />
          <div className="h-3 w-1/2 bg-gray-100 rounded" />
          <div className="h-8 w-full bg-gray-100 rounded-lg mt-4" />
        </div>
      </div>
    ))}
    <span className="sr-only">Loading vehicles…</span>
  </div>
);

export default CarGridSkeleton;
