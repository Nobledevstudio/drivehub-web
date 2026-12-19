import { Outlet, useLocation, useSearchParams } from "react-router-dom";
import Navbar from "../components/dashboard/Navbar";
import Sidebar from "../components/dashboard/Sidebar";
import { useState } from "react";

const DashboardLayout = () => {
  const { pathname, state } = useLocation();
  const [params, setParams] = useSearchParams();
  const [filter, setFilter] = useState({ pathname: "", query: "" });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const focus = params.get("q") ?? params.get("vehicle");
  const searchState = {
    search: focus ?? (filter.pathname === pathname ? filter.query : ""),
    setSearch(query: string) {
      setFilter({ pathname, query });
      if (focus !== null || params.has("sale") || params.has("booking")) setParams({}, { replace: true });
    },
  };

  return (
    <div className="fixed inset-0 flex h-dvh overflow-hidden">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Navbar userSearch={searchState} onMenuClick={() => setSidebarOpen(true)} />
        <main key={state?.activityKey} className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain p-4">
          <Outlet context={searchState} />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
