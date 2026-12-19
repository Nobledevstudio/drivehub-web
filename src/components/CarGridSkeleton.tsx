import { Bone, LoadingRegion } from "./common/PageSkeletons";

interface CarGridSkeletonProps {
  count?: number;
  /** Pass the grid classes of the real results so the layout does not jump when cars arrive. */
  className?: string;
  label?: string;
}

/** Placeholder cards matching components/Car.tsx: image, title, meta, location and price row. */
const CarGridSkeleton = ({
  count = 4,
  className = "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6",
  label = "Loading vehicles",
}: CarGridSkeletonProps) => (
  <LoadingRegion label={label} className={className}>
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="bg-white border border-gray-100 rounded-2xl">
        <Bone className="h-28 sm:h-40 md:h-45 w-full rounded-xl" />
        <div className="px-4 py-3">
          <Bone className="h-5 w-3/4" />
          <Bone className="mt-2 h-4 w-1/2" />
          <div className="mt-3 flex items-center justify-between gap-3">
            <Bone className="h-4 w-1/3" />
            <Bone className="h-4 w-8" />
          </div>
          <div className="mt-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <Bone className="h-5 w-24" />
            <Bone className="h-8 w-full md:w-24 rounded-lg" />
          </div>
        </div>
      </div>
    ))}
  </LoadingRegion>
);

export default CarGridSkeleton;
