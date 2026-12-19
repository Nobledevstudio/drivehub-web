import { CalendarDays, ClipboardCheck, ShoppingCart } from "lucide-react";
import { Link, useOutletContext } from "react-router-dom";
import { useSessionUser } from "../../services/authServices";
import { useCustomerRows, type Activity } from "../../hooks/useCustomerRows";
import StatCard from "../../components/ui/StatCard";
import Button from "../../components/ui/Button";
import { buttonClasses } from "../../components/ui/buttonStyles";
import { shortDate } from "../../components/admin/vehicleList";
import RentalCard, { type Rental } from "./RentalCard";
import Wishlist from "./Wishlist";
import { ListRowsSkeleton, LoadingRegion } from "../../components/common/PageSkeletons";

export default function CustomerDashboard() {
  const user = useSessionUser();
  const {search, setSearch} = useOutletContext<{search: string; setSearch: (s: string) => void}>();
  const query = search.trim().toLowerCase();
  const rentals = useCustomerRows<Rental>("/bookings/user", "booking");
  const today = new Intl.DateTimeFormat("sv-SE", {timeZone:"Africa/Lagos"}).format(new Date());
  const upcoming = rentals.rows?.filter(r => (r.status === "approved" || r.status === "pending") &&
    r.startDate && r.endDate && (r.pickedUpAt || r.endDate.slice(0,10) > today) && r.startDate < r.endDate &&
    (r.status === "approved" || r.startDate.slice(0,10) >= today))
    .sort((a,b) => Number(a.status === "pending") - Number(b.status === "pending") ||
      Date.parse(a.startDate!) - Date.parse(b.startDate!))[0];
  const featured = !query && upcoming;
  const purchases = useCustomerRows<Activity>("/purchases/user", "purchase");
  const requests = useCustomerRows<Activity>("/vehicle-requests");
  const groups = [
    {title:"My Rentals", label:"Rental", icon:CalendarDays, path:"/customer/rentals", ...rentals},
    {title:"My Purchases", label:"Purchase", icon:ShoppingCart, path:"/customer/purchases", ...purchases},
    {title:"Vehicle Requests", label:"Request", icon:ClipboardCheck, path:"/customer/inspections", ...requests},
  ];
  const activity = groups.flatMap(group => (group.rows ?? []).map(row => ({
    ...row, label: row.kind || group.label, icon: group.icon, path: group.path,
    name: [row.car?.brand, row.car?.model].filter(Boolean).join(" ") || "Vehicle unavailable",
  }))).filter(row => [row.label, row.name, row.status, row._id].join(" ").toLowerCase().includes(query))
    .sort((a,b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const loading = groups.some(group => !group.rows && !group.failed);
  const failures = groups.filter(group => group.failed);

  return <div className="space-y-6 wrap-anywhere">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="font-heading text-2xl font-bold sm:text-3xl">Welcome back, {user?.name} 👋</h1>
        <p className="mt-1 text-gray-500">Track your activity and revisit your favourite vehicles.</p>
      </div>
      <Link to="/listings" className={buttonClasses({size:"sm"})}>Explore vehicles</Link>
    </header>
    <div className="grid gap-3 md:grid-cols-3">
      {groups.map(group => <StatCard key={group.title} title={group.title} icon={group.icon}
        value={group.failed ? "—" : group.rows?.length ?? "…"}/>)}
    </div>
    {query && <Button size="sm" variant="neutral" onClick={() => setSearch("")}>Clear search</Button>}
    <div className={featured ? "grid items-start gap-5 xl:grid-cols-2" : ""}>
      {featured && <section className="min-w-0 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-heading text-xl font-bold">{featured.status === "pending" ? "Awaiting approval" :
            featured.pickedUpAt ? "Current rental" : "Next pickup"}</h2>
          <Link to="/customer/rentals" className="text-sm font-semibold hover:underline">All rentals →</Link>
        </div>
        <RentalCard rental={featured} preview/>
      </section>}
    <section className="min-w-0 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
      <h2 className="font-heading text-xl font-bold">Recent activity</h2>
      {failures.map(group => <div key={group.title} role="alert" className="mt-3">
        Could not load {group.title}. <Button size="sm" variant="neutral" onClick={group.retry}>Retry</Button>
      </div>)}
      {loading && <LoadingRegion label="Loading activity" className="mt-2"><ListRowsSkeleton rows={4}/></LoadingRegion>}
      {!loading && !failures.length && !activity.length && <p className="mt-3 text-sm text-gray-500">
        {query ? "No matching activity." : "Your rentals, purchases and requests will appear here."}
      </p>}
      <ul className="mt-2 max-h-80 divide-y divide-gray-100 overflow-y-auto">
        {activity.map(row => {
          const date = row.scheduledAt || row.startDate;
          const content = <>
            <span className="rounded-full bg-amber-50 p-2 text-amber-700"><row.icon size={20}/></span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{row.name}</p>
              <p className="text-xs text-gray-500"><span className="capitalize">{row.label}</span> · {date ? "Scheduled " : ""}{shortDate(date || row.createdAt)}</p>
            </div>
            <span className={"rounded-full px-3 py-1 text-xs font-medium capitalize " +
              (["confirmed","completed","approved"].includes(row.status) ? "bg-green-100 text-green-800" :
                row.status === "pending" ? "bg-amber-100 text-amber-900" : "bg-gray-100 text-gray-700")}>{row.status}</span>
          </>;
          return <li key={row._id} className="text-sm">
            <Link className="flex items-center gap-3 py-3 hover:bg-amber-50" to={row.label === "Rental" ? row.path + "?booking=" + row._id : row.label === "Purchase" ? row.path+"?sale="+row._id : row.path}>{content}</Link>
          </li>;
        })}
      </ul>
    </section>
    </div>
    <Wishlist preview/>
  </div>;
}
