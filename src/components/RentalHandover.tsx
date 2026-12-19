import { useState } from "react";
import axios from "axios";
import { api } from "../services/api";
import { useNow } from "../hooks/useNow";
import { rentalStage, type RentalState } from "../utils/rental";
import Button from "./ui/Button";

const stamp = (value: string) => new Date(value).toLocaleString("en-GB", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos",
});

export default function RentalHandover({row, refresh}: {row: RentalState; refresh?: () => void}) {
  const now = useNow();
  const stage = rentalStage(row, now);
  const action = stage === "pickup due" ? "pickup" : stage === "active" || stage === "overdue" ? "return" : null;
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function save() {
    if (!action || busy || !confirmed || !refresh) return;
    setBusy(true);
    try {
      await api.patch("/bookings/" + row._id + "/handover", {action}, {timeout:15000});
      refresh();
    } catch (err) {
      setError((axios.isAxiosError(err) && err.response?.data?.message) || "Could not verify the update. Refresh to check the booking.");
      setBusy(false);
    }
  }
  if (!row.pickedUpAt && !row.returnConflict && !action && stage !== "pickup missed") return null;
  return <div className={"space-y-2 rounded-xl p-3 text-sm " + (stage === "overdue" || row.returnConflict ? "bg-red-50 text-red-900" : "bg-amber-50 text-gray-900")}>
    {row.returnConflict && <p>The previous rental is overdue. This booking is still on file. Pickup is blocked until the vehicle returns.</p>}
    {stage === "pickup missed" && <p>The pickup window ended without a recorded handover. Contact support for review.</p>}
    {row.pickedUpAt && <p>Picked up {stamp(row.pickedUpAt)} WAT</p>}
    {row.returnedAt && <p>Returned {stamp(row.returnedAt)} WAT</p>}
    {stage === "overdue" && <p className="font-semibold">Return overdue. New bookings are paused.</p>}
    {refresh && action && <>
      <label className="flex items-start gap-2 py-2">
        <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-brand" disabled={busy}
          checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>
        {action === "pickup" ? "I verified the customer and handed over this vehicle." : "I received this vehicle back from the customer."}
      </label>
      <Button size="sm" fullWidth disabled={busy || !confirmed} onClick={save}>{busy ? "Saving…" : "Confirm " + action}</Button>
      {error && <p role="alert" className="text-red-800">{error}</p>}
    </>}
  </div>;
}
