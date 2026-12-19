import Button from "../../components/ui/Button";
import { ChevronRight, User2, PlusIcon, UsersIcon, ShoppingBagIcon, SearchIcon, DownloadIcon, Calendar } from "lucide-react"
import { useEffect, useState } from "react"
import { getUsers } from "../../services/adminServices";
import StatCard from "../../components/ui/StatCard";
import DatePicker from "react-datepicker";
import UsersTable from "../../components/admin/UsersTable";
import { FilterBarSkeleton, HeaderSkeleton, LoadingRegion, StatCardsSkeleton, TableSkeleton } from "../../components/common/PageSkeletons";
import { Link, useOutletContext } from "react-router-dom";

import UserDialog, { type UserDialogState } from "../../components/admin/UserDialog";
import { filterUsers, exportUsers } from "../../components/admin/userList";
import "react-datepicker/dist/react-datepicker.css";

export interface User {
  _id: string;
  name: string;
  email: string;
  role: "customer" | "dealer" | "admin";
  phone: string;
  profileImage?: string;
  /** Dealers: details from sign-up, shown for approval review. */
  businessName?: string;
  registrationNumber?: string;
  location?: string;
  status: "active" | "pending" | "inactive" | "banned";
  updatedAt?: string;
  dealerReview?: {decision?:string; reason?:string; at?:string};
  joinedDate: string;
}


const Users = () => {

  const { search, setSearch } = useOutletContext<{ search: string; setSearch: (value: string) => void }>();
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [joinedDate, setJoinedDate] = useState<Date | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [dialog, setDialog] = useState<UserDialogState | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    getUsers().then(data => {
      if (active) setUsers(data);
    }).catch(() => {
      if (active) setFailed(true);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [attempt]);

  function resetFilters() {
    setSearch("");
    setRole("");
    setStatus("");
    setJoinedDate(null);
  }

  function onSaved(saved: User, removed: boolean) {
    setUsers(previous => {
      if (removed) return previous.filter(user => user._id !== saved._id);
      if (dialog?.mode === "create") return [saved, ...previous];
      return previous.map(user => user._id === saved._id ? saved : user);
    });
    if (dialog?.mode === "create") resetFilters();
    setDialog(null);
  }

  const filtered = filterUsers(users, search, role, status, joinedDate);
  const stats = [
    { title: "Total Users", role: "", icon: UsersIcon },
    { title: "Customer Users", role: "customer", icon: User2 },
    { title: "Dealer Users", role: "dealer", icon: ShoppingBagIcon },
    { title: "Admin Users", role: "admin", icon: UsersIcon },
  ];

  if (failed) return (
    <div role="alert" className="space-y-4 p-8 text-center">
      <p>Unable to load users. Check your connection and try again.</p>
      <Button onClick={() => { setFailed(false); setLoading(true); setAttempt(n => n + 1); }}>Try again</Button>
    </div>
  );

  if (loading) {
    return (
      <LoadingRegion label="Loading users…" className="space-y-6">
        <HeaderSkeleton title={<h2 className="text-2xl font-heading font-semibold text-gray-900">Users</h2>} />
        <StatCardsSkeleton />
        <FilterBarSkeleton fields={3} />
        <TableSkeleton rows={8} columns={6} />
      </LoadingRegion>
    )
  }


  return (
    <div>
      {/* ------------------------ Users Header ------------------------ */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        {/* Left */}
        <div>
          <h2 className="text-2xl font-heading font-semibold text-gray-900">
            Users
          </h2>
          <p className="mt-1 text-sm font-sans text-gray-500">
            Manage all users on the platform.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Breadcrumb */}
          <nav className="flex items-center text-sm text-gray-500">
            <Link to="/admin/dashboard" className="hover:underline">
              Dashboard
            </Link>
            <ChevronRight className="mx-1 h-4 w-4" />
            <span className="font-medium text-gray-900">Users</span>
          </nav>

          {/* Action Button */}
          <Button size="sm" onClick={() => setDialog({ mode: "create" })}>
            <PlusIcon className="h-4 w-4" />
            Add New User
          </Button>
        </div>
      </div>


      {/* ------------------------ Users Stats ------------------------ */}

      {/* User Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        {stats.map(stat => (
          <button key={stat.title} type="button" aria-pressed={role === stat.role}
            className="rounded-xl text-left hover:cursor-pointer focus-visible:ring-2 focus-visible:ring-amber-500"
            onClick={() => { resetFilters(); setRole(stat.role); }}>
            <StatCard title={stat.title} icon={stat.icon}
              value={stat.role ? users.filter(user => user.role === stat.role).length : users.length} />
          </button>
        ))}
      </div>

      {/* ------------------------ Filters ------------------------ */}
      <div className="mt-6 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">

          {/* Search */}
          <div className="relative w-full xl:flex-1">
            <SearchIcon
              className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
            />

            <input
              type="search" aria-label="Search users" value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search users..."
              className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-4 text-sm outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
            />
          </div>

          {/* Filters */}
          <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 xl:flex xl:w-auto xl:shrink-0">

            {/* Role */}
            <select aria-label="Filter by role" value={role} onChange={e => setRole(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-100 xl:w-36"
            >
              <option value="">All Roles</option>
              <option value="customer">Customers</option>
              <option value="dealer">Dealers</option>
              <option value="admin">Admins</option>
            </select>

            {/* Status */}
            <select aria-label="Filter by status" value={status} onChange={e => setStatus(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-100 xl:w-36"
            >
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="pending">Pending</option>
              <option value="banned">Banned</option>
            </select>

            {/* Joined Date */}
            <div className="relative w-full sm:col-span-2 xl:w-48">
              <Calendar
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500"
              />

              <label htmlFor="joined-date" className="sr-only">Joined date</label>
              <DatePicker id="joined-date"
                selected={joinedDate}
                onChange={(date: Date | null) => setJoinedDate(date)}
                placeholderText="Joined Date"
                dateFormat="dd MMM yyyy"
                isClearable
                className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-4 text-sm outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
              />
            </div>
          </div>

          {/* Export */}
          <button disabled={!filtered.length} onClick={() => exportUsers(filtered)}
            type="button"
            className="disabled:opacity-50 disabled:cursor-not-allowed flex w-full shrink-0 items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100 sm:w-auto xl:w-auto"
          >
            <DownloadIcon className="h-4 w-4" />
            Export
          </button>

        </div>
      </div>

      <div>
        {(search || role || status || joinedDate) && (
          <div className="mt-4 flex items-center justify-between text-sm">
            <span aria-live="polite">{filtered.length} of {users.length} users</span>
            <button type="button" onClick={resetFilters} className="font-medium underline">Clear filters</button>
          </div>
        )}
        <UsersTable users={filtered} onAction={(mode, user) => setDialog({ mode, user })} />
        {dialog && <UserDialog state={dialog} onClose={() => setDialog(null)} onSaved={onSaved} />}
      </div>

    </div>
  )
}

export default Users
