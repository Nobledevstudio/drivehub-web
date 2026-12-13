import axios from "axios";
import { LogOut } from "lucide-react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { api } from "../../services/api";
import { clearSession, getToken } from "../../services/authServices";
import Button from "../ui/Button";

export default function LogoutButton({ sidebar = false }: { sidebar?: boolean }) {
  const navigate = useNavigate();

  async function logout() {
    const token = getToken();
    if (token) clearSession(token);
    navigate("/login", { replace: true });
    if (!token) return;
    try {
      await api.post("/auth/logout", null, {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 8000,
      });
      toast.success("Signed out");
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) return;
      toast.error("Signed out locally. The server couldn't confirm logout.");
    }
  }

  return sidebar ? (
    <button type="button" onClick={logout}
      className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-gray-600 hover:bg-gray-100">
      <LogOut size={20} /> Logout
    </button>
  ) : <Button variant="outline" size="sm" pill onClick={logout}>Logout</Button>;
}
