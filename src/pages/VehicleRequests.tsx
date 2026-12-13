import { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { api } from "../services/api";
import { getCurrentUser } from "../services/authServices";
import Button from "../components/ui/Button";

interface RequestRow {
  _id: string;
  car: { _id: string; brand: string; model: string; year: number } | null;
  dealer?: { name: string };
  user?: { name: string; email: string };
  scheduledAt?: string;
  location?: string;
  phone?: string;
  method?: string;
  notes?: string;
  createdAt: string;
  kind: "inspection" | "message" | "report";
  status: "pending" | "confirmed" | "declined" | "completed";
}

export default function VehicleRequests() {
  const role = getCurrentUser()?.role;
  const [rows, setRows] = useState<RequestRow[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);
  const [purchase, setPurchase] = useState("");

  async function load() {
    setBusy(true);
    setError("");
    try {
      const { data } = await api.get("/vehicle-requests");
      setRows(data.data);
    } catch {
      setError("Could not load requests. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function respond(row: RequestRow, status: string) {
    setBusy(true);
    setError("");
    try {
      if (status === "purchase") {
        await api.post("/purchases", { carId: row.car?._id });
        setPurchase(row._id);
      } else {
        await api.patch("/vehicle-requests/" + row._id, { status });
        await load();
      }
    } catch (err) {
      setError((axios.isAxiosError(err) && err.response?.data?.message) || "Could not update this request.");
    } finally {
      setBusy(false);
    }
  }

  return <section className="mx-auto max-w-4xl space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="font-heading text-2xl font-bold">{role === "admin" ? "Inspections and reports" : "Vehicle requests"}</h1>
      <Button variant="neutral" size="sm" disabled={busy} onClick={load}>Refresh</Button>
    </div>
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {busy && <p role="status">Updating requests…</p>}
    {!busy && !error && !rows.length && <p>No requests yet.</p>}
    {rows.map(row => (
      <article key={row._id} className="space-y-3 rounded-xl border border-gray-200 bg-white p-5 text-sm shadow-sm wrap-anywhere">
        <div className="flex flex-wrap justify-between gap-2">
          <h2 className="font-heading text-lg font-semibold">{row.car ? <Link className="hover:underline" to={"/car/" + row.car._id}>{row.car.year} {row.car.brand} {row.car.model}</Link> : "Listing removed"}</h2>
          <span className="self-center rounded-full bg-gray-100 px-3 py-1 text-xs font-medium capitalize">{row.kind} · {row.kind === "inspection" ? row.status : role === "customer" ? "Sent" : "Received"}</span>
        </div>
        <p className="text-gray-600">{role === "customer" ? row.dealer?.name : [row.user?.name, row.user?.email, row.phone].filter(Boolean).join(" · ")} · {new Date(row.createdAt).toLocaleDateString()}</p>
        {row.scheduledAt && <p className="font-medium">{new Date(row.scheduledAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })} {Intl.DateTimeFormat().resolvedOptions().timeZone} · {row.location} {row.method}</p>}
        {row.notes && <p className="whitespace-pre-line text-gray-700">{row.notes}</p>}
        {role === "dealer" && row.kind === "inspection" && row.status === "pending" && <div className="flex gap-3">
          <Button size="sm" disabled={busy || Date.parse(row.scheduledAt || "") <= Date.now()} onClick={() => respond(row, "confirmed")}>Confirm</Button>
          <Button size="sm" variant="neutral" disabled={busy} onClick={() => respond(row, "declined")}>Decline</Button>
        </div>}
        {role === "dealer" && row.status === "confirmed" &&
          <Button size="sm" disabled={busy || Date.parse(row.scheduledAt || "") > Date.now()} onClick={() => respond(row, "completed")}>Mark inspection complete</Button>}
        {role === "customer" && row.status === "completed" && row.car &&
          (purchase === row._id ? <p role="status">Purchase request submitted. No payment was taken.</p> :
            <Button size="sm" disabled={busy} onClick={() => respond(row, "purchase")}>Request purchase</Button>)}
        {role === "admin" && row.kind === "report" && <Link className="underline" to="/admin/vehicles">Manage listings</Link>}
      </article>
    ))}
  </section>;
}
