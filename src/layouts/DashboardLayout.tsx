import { Outlet, useMatch } from "react-router-dom"
import Navbar from "../components/dashboard/Navbar"
import Sidebar from "../components/dashboard/Sidebar"
import { useState } from "react";


const DashboardLayout = () => {

  const customerPage = useMatch("/customer/:page")?.params.page;
  const customerSearch = customerPage === "dashboard" || customerPage === "wishlist";
  const dealerPage = useMatch("/dealer/:page")?.params.page;
  const dealerSearch = dealerPage && ["dashboard", "vehicles", "payments", "purchases"].includes(dealerPage);
  const [dealerQuery, setDealerQuery] = useState("");
  const usersPage = useMatch("/admin/users");
  const vehiclesPage = useMatch("/admin/vehicles");
  const [vehicleQuery, setVehicleQuery] = useState("");
  const [search, setSearch] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const searchState = dealerSearch ? { search: dealerQuery, setSearch: setDealerQuery } : vehiclesPage ? { search: vehicleQuery, setSearch: setVehicleQuery } : { search, setSearch };

  return (
    <div className="flex h-screen">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <div className="flex flex-1 flex-col overflow-hidden">
            <Navbar userSearch={usersPage || vehiclesPage || dealerSearch || customerSearch ? searchState : undefined} onMenuClick={() => setSidebarOpen(true)} />
            <main className="flex-1 overflow-y-auto p-4">
               <Outlet context={searchState} />
            </main>
        </div>
    </div>
  )
}

export default DashboardLayout
