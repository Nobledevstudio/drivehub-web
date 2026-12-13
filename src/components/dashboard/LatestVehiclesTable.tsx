import { Link } from "react-router-dom";
import VehiclesTable, { type VehiclesTableProps } from "../admin/VechiclesTables";

export default function LatestVehiclesTable(props: VehiclesTableProps) {
  return (
    <section className="mt-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-heading text-lg font-semibold text-gray-900">Latest Vehicles</h2>
        <Link to="/admin/vehicles" className="rounded-lg border border-amber-300 px-4 py-2 text-sm font-medium text-amber-800 hover:bg-amber-50">
          View All Vehicles
        </Link>
      </div>
      <VehiclesTable {...props} />
    </section>
  );
}
