import type { CarItem } from "../../data/carData";
import { useEffect, useRef, useState } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import Button from "../../components/ui/Button";
import { getCurrentUser } from "../../services/authServices";
import { getCarStatus, getDashboardStats, getRecentActivties, getRecentCars } from "../../services/adminServices";
import StatCard from "../../components/ui/StatCard";
import {
  Car,
  Users,
  CalendarCheck,
  ShoppingCart,
} from "lucide-react"
import VechicleStatusChart from "../../components/dashboard/VechicleStatusChart";
import RecentActivities from "../../components/dashboard/RecentActivities";
import LatestVehiclesTable from "../../components/dashboard/LatestVehiclesTable";
import { Bone, LoadingRegion, PanelSkeleton, StatCardsSkeleton, TableSkeleton } from "../../components/common/PageSkeletons";

const AdminDashboard = () => {
  const user = getCurrentUser();
  const [loading, setLoading] = useState(true);
  // failed: the first load failed, so there is nothing to show. refreshFailed: a later refresh
  // failed, so the last figures stay on screen with a warning.
  const loaded = useRef(false);
  const [failed, setFailed] = useState(false);
  const [refreshFailed, setRefreshFailed] = useState(false);
  const [stats, setStats] = useState({
    cars: 0,
    users: 0,
    bookings: 0,
    purchases: 0,
  })

  const [vehicleStatus, setVehicleStatus] = useState({
    available: 0,
    sold: 0,
    rented: 0,
    reserved: 0
  });

  const [activities, setActivities] = useState([]);
  const [recentCars, setRecentCars] = useState<CarItem[]>([]);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let current = true;

    const fetchDashboard = async () => {
      try {
        const [statsData, vehicleData, activityData, recentCarsData] =
          await Promise.all([
            getDashboardStats(),
            getCarStatus(),
            getRecentActivties(),
            getRecentCars(),
          ]);

        if (!current) return;
        setStats(statsData);
        setVehicleStatus(vehicleData);
        setActivities(activityData);
        setRecentCars(Array.isArray(recentCarsData?.cars) ? recentCarsData.cars : []);
        loaded.current = true;
        setFailed(false);
        setRefreshFailed(false);
      } catch (error) {
        if (!current) return;
        console.error(error);
        if (loaded.current) setRefreshFailed(true);
        else setFailed(true);
      } finally {
        if (current) setLoading(false);
      }
    };

    fetchDashboard();
    return () => { current = false; };
  }, [revision]);

  const retry = () => {
    if (!loaded.current) setLoading(true);
    setFailed(false);
    setRefreshFailed(false);
    setRevision((n) => n + 1);
  };

  if (failed && !loading) {
    return (
      <div>
        <h1 className="text-3xl font-bold font-heading"> Welcome back, {user?.name} 👋 </h1>
        <div role="alert" className="mt-6 rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center">
          <AlertTriangle className="mx-auto mb-3 text-amber-600" size={32} />
          <p className="font-heading text-lg font-semibold text-gray-900">We couldn't load the dashboard</p>
          <p className="mt-1 mb-5 text-sm text-gray-500">Check your connection or try again in a moment.</p>
          <Button size="sm" onClick={retry}><RotateCcw size={16} />Try again</Button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <LoadingRegion label="Loading dashboard…">
        <h1 className="text-3xl font-bold font-heading"> Welcome back, {user?.name} 👋 </h1>
        <Bone className="mt-3 mb-2 h-4 w-72 max-w-full" />
        <StatCardsSkeleton />
        <div className="mt-5 flex flex-col gap-5 md:flex-row">
          <div className="w-full md:flex-2"><PanelSkeleton chart /></div>
          <div className="w-full md:flex-2"><PanelSkeleton lines={5} /></div>
        </div>
        <div className="mt-5"><TableSkeleton rows={5} media /></div>
      </LoadingRegion>
    );
  }

  return (
    <div>
      <h1 className="text-3xl font-bold font-heading"> Welcome back, {user?.name} 👋 </h1>
      <p className="mt-2 text-gray-500">  Here's what's happening on DriveHub today. </p>

      {refreshFailed && (
        <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <span className="flex items-center gap-2"><AlertTriangle size={16} className="shrink-0" />Couldn't refresh the dashboard. Showing the last loaded figures.</span>
          <Button variant="neutral" size="sm" onClick={retry}><RotateCcw size={16} />Retry</Button>
        </div>
      )}

      {/* Dashboard Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        <StatCard title="Total Cars" value={stats.cars} icon={Car} />
        <StatCard title="Total Users" value={stats.users} icon={Users} />
        <StatCard title="Total Bookings" value={stats.bookings} icon={CalendarCheck} />
        <StatCard title="Total Purchases" value={stats.purchases} icon={ShoppingCart} />
      </div>

      <div className="mt-5 flex flex-col gap-5 md:flex-row">
        <div className="w-full md:flex-2">
          <VechicleStatusChart vehicleStatus={vehicleStatus} />
        </div>

        <div className="w-full md:flex-2">
          <RecentActivities activities={activities} />
        </div>
      </div>

      <LatestVehiclesTable cars={recentCars} onChange={(car, deleted) => {
        setRecentCars(rows => deleted ? rows.filter(row => row._id !== car._id)
          : rows.map(row => row._id === car._id ? car : row));
        setRevision(n => n + 1);
      }} />
    </div>
  );
};

export default AdminDashboard;
