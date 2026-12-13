import { useEffect, useRef, useState } from "react";
import { Flag, Heart } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { api } from "../services/api";
import { getCurrentUser, getToken, updateUser, useSessionUser } from "../services/authServices";
import Button from "./ui/Button";

export function SaveVehicle({ id, resume = false }: { id: string; resume?: boolean }) {
  const user = useSessionUser();
  const saved = user?.wishlist?.includes(id);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const resuming = useRef(false);

  async function change(remove: boolean) {
    const token = getToken();
    if (!token || !user) {
      navigate("/login", { state: { returnTo: "/car/" + id, saveVehicle: true } });
      return;
    }
    setBusy(true);
    try {
      const url = "/vehicle-requests/wishlist/" + id;
      if (remove) await api.delete(url);
      else await api.put(url);
      const current = getCurrentUser();
      if (!current || getToken() !== token) return;
      const others = (current.wishlist ?? []).filter(value => value !== id);
      updateUser(token, { ...current, wishlist: remove ? others : [...others, id] });
      toast.success(remove ? "Removed from wishlist" : "Saved to wishlist");
    } catch {
      toast.error("Could not update your wishlist. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!resume || !location.state?.saveVehicle || user?.role !== "customer" || resuming.current) return;
    resuming.current = true;
    navigate(location.pathname, { replace: true, state: null });
    if (!saved) void change(false);
  });

  if (user && user.role !== "customer") return null;
  return <button type="button" disabled={busy} aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
    aria-pressed={!!saved} onClick={() => change(!!saved)}
    className="absolute top-3 right-3 z-10 rounded-full bg-white/95 p-2.5 text-gray-700 shadow-sm hover:text-red-600 focus-visible:ring-2 focus-visible:ring-amber-500">
    <Heart size={19} className={saved ? "fill-red-500 text-red-500" : ""} />
  </button>;
}

export function ReportVehicle({ id }: { id: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [notes, setNotes] = useState("");
  return <>
    <button type="button" onClick={() => dialog.current?.showModal()} className="inline-flex items-center gap-2 text-sm text-gray-600 hover:underline">
      <Flag size={15} /> Report listing
    </button>
    <dialog ref={dialog} aria-label="Report listing" className="m-auto w-[min(92vw,26rem)] rounded-xl bg-white p-6 backdrop:bg-black/40">
      <form className="space-y-4" onSubmit={async event => {
        event.preventDefault();
        setBusy(true);
        try {
          await api.post("/vehicle-requests", { kind: "report", carId: id, notes });
          dialog.current?.close();
          setNotes("");
          toast.success("Report sent to the admin team");
        } catch { toast.error("Unable to send report. Please try again."); }
        finally { setBusy(false); }
      }}>
        <label className="font-heading text-lg font-semibold">Report listing
          <textarea required maxLength={500} value={notes} onChange={e => setNotes(e.target.value)}
            placeholder="What should our team review?" className="mt-3 block w-full rounded-lg border border-gray-300 p-3 text-sm font-normal" />
        </label>
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="neutral" onClick={() => dialog.current?.close()}>Cancel</Button>
          <Button size="sm" type="submit" disabled={busy || !notes.trim()}>Send report</Button>
        </div>
      </form>
    </dialog>
  </>;
}
