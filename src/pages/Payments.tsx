import { useEffect, useState, type ReactNode } from "react";
import { Link, useOutletContext, useSearchParams } from "react-router-dom";
import { Download, RefreshCw } from "lucide-react";
import axios from "axios";
import { api } from "../services/api";
import { useSessionUser } from "../services/authServices";
import Button from "../components/ui/Button";

interface Refund {
  id: string;
  reference: string;
  reason: string;
  amount: number;
  currency: string;
  state: string;
  note?: string;
  decision?: string;
  externalReference?: string;
  openedAt: string;
}
interface Payment {
  id: string;
  kind: "rental" | "purchase";
  title: string;
  reference?: string;
  method: string;
  state: string;
  amount: number | null;
  paid: boolean;
  canCheck: boolean;
  canRequest: boolean;
  refunds: Refund[];
}
type Action = "request" | "record" | "decline" | "check" | "receipt";
const money = (amount: number | null, currency = "NGN") =>
  amount == null
    ? "Unknown amount"
    : new Intl.NumberFormat("en-NG", { style: "currency", currency }).format(
        amount / 100,
      );
const field =
  "min-w-0 rounded-lg border border-gray-300 bg-white p-3 text-sm focus:ring-2 focus:ring-brand";

function Review({
  row,
  reload,
}: {
  row: Payment;
  reload: (message: string) => void;
}) {
  const role = useSessionUser()?.role;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState<{ action: Action; item?: Refund }>();
  const path = "/payments/records/" + row.kind + "/" + row.id;
  async function send(action: Action, data?: FormData) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (action === "receipt") {
        const response = await api.get(path + "/receipt", {
          responseType: "blob",
          timeout: 20000,
        });
        if (response.data.type !== "application/pdf") throw Error();
        const url = URL.createObjectURL(response.data);
        const link = document.createElement("a");
        link.href = url;
        link.download = "DriveHub-" + row.kind + "-" + row.id + ".pdf";
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 30000);
      } else {
        const response = await api.post(
          path,
          {
            action,
            caseId: form?.item?.id,
            note: data?.get("note"),
            reference: data?.get("reference"),
          },
          { timeout: 25000 },
        );
        reload(response.data.data.message);
      }
    } catch (err) {
      setError(
        (axios.isAxiosError(err) && err.response?.data?.message) ||
          "Could not confirm the result. Refresh before trying again.",
      );
    } finally {
      setBusy(false);
    }
  }
  const target =
    row.kind === "purchase"
      ? "purchases?sale="
      : role === "dealer"
        ? "bookings?reference="
        : role === "admin"
          ? "rentals?q="
          : "rentals?booking=";
  return (
    <article className="min-w-0 space-y-4 rounded-2xl border border-gray-200 bg-white p-5 text-sm shadow-sm wrap-anywhere">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="capitalize text-gray-600">
            {row.kind} · {row.method}
          </p>
          <h2 className="font-heading text-lg font-bold">{row.title}</h2>
        </div>
        <span
          className={
            "rounded-full px-3 py-1 text-xs font-semibold " +
            (row.state === "Verified"
              ? "bg-green-100 text-green-800"
              : row.state === "Refunded"
                ? "bg-blue-100 text-blue-800"
                : "bg-amber-100 text-amber-900")
          }
        >
          {row.state}
        </span>
      </div>
      <div>
        <p className="font-heading text-xl font-bold">{money(row.amount)}</p>
        <p className="text-gray-600">
          {row.paid ? "Payment" : "Expected amount"} · {row.reference || row.id}
        </p>
      </div>
      {row.refunds.map((item) => (
        <div className="space-y-2 rounded-xl bg-gray-50 p-3" key={item.id}>
          <p className="font-semibold capitalize">
            {item.reason} · {money(item.amount, item.currency)} · {item.state}
          </p>
          <p>
            Charge {item.reference} ·{" "}
            {new Date(item.openedAt).toLocaleDateString()}
          </p>
          {item.note && <p>{item.note}</p>}
          {item.decision && <p>{item.decision}</p>}
          {item.externalReference && (
            <p>Refund reference {item.externalReference}</p>
          )}
          {role === "admin" && item.state === "review" && !form && (
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                disabled={busy}
                onClick={() => setForm({ action: "record", item })}
              >
                Record external refund
              </Button>
              {item.reason === "requested" && (
                <Button
                  size="sm"
                  variant="neutral"
                  disabled={busy}
                  onClick={() => setForm({ action: "decline", item })}
                >
                  Decline
                </Button>
              )}
            </div>
          )}
        </div>
      ))}
      {form && (
        <form
          className="grid gap-3 rounded-xl bg-amber-50 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            void send(form.action, new FormData(e.currentTarget));
          }}
        >
          {form.action === "record" && form.item ? (
            <>
              <p>
                Confirm the full refund of{" "}
                {money(form.item.amount, form.item.currency)} for{" "}
                {form.item.reference} was already processed externally. DriveHub
                will only record it.
              </p>
              {form.item.reason === "requested" && (
                <p>This cancels the rental and releases its dates.</p>
              )}
              <label>
                External refund reference
                <input
                  className={field + " mt-1 w-full"}
                  name="reference"
                  required
                  minLength={4}
                  maxLength={80}
                />
              </label>
            </>
          ) : (
            <>
              {form.action === "request" && (
                <p>
                  Pickup will pause during review. A recorded refund cancels
                  your rental.
                </p>
              )}
              <label>
                {form.action === "request"
                  ? "Reason for request"
                  : "Reason for declining"}
                <textarea
                  required
                  name="note"
                  maxLength={400}
                  className={field + " mt-1 w-full"}
                />
              </label>
            </>
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm" disabled={busy}>
              {form.action === "record"
                ? "Confirm refund recorded"
                : form.action === "request"
                  ? "Submit request"
                  : "Confirm decline"}
            </Button>
            <Button
              size="sm"
              disabled={busy}
              variant="neutral"
              onClick={() => {
                setForm(undefined);
                setError("");
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      )}
      <div className="flex flex-wrap items-center gap-3">
        {row.paid && (
          <Button
            size="sm"
            variant="neutral"
            disabled={busy}
            onClick={() => send("receipt")}
          >
            <Download size={16} />
            PDF receipt
          </Button>
        )}
        {row.canCheck && (
          <Button size="sm" disabled={busy} onClick={() => send("check")}>
            Check payment
          </Button>
        )}
        {row.canRequest && !form && (
          <Button
            size="sm"
            variant="neutral"
            disabled={busy}
            onClick={() => setForm({ action: "request" })}
          >
            Request refund
          </Button>
        )}
        <Link
          className="font-semibold underline"
          to={"/" + role + "/" + target + row.id}
        >
          View {row.kind}
        </Link>
      </div>
      {busy && <p role="status">Checking…</p>}
      {error && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}
    </article>
  );
}

export default function Payments({ children }: { children: ReactNode }) {
  const [params, setParams] = useSearchParams();
  const legacy =
    params.has("sale") || params.has("reference") || params.has("manage");
  const { search, setSearch } = useOutletContext<{
    search: string;
    setSearch: (s: string) => void;
  }>();
  const [rows, setRows] = useState<Payment[]>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [message, setMessage] = useState("");
  const [state, setState] = useState("");
  const role = useSessionUser()?.role;
  useEffect(() => {
    if (legacy) return;
    const controller = new AbortController();
    api
      .get("/payments/records", { signal: controller.signal, timeout: 15000 })
      .then(({ data }) => {
        if (!Array.isArray(data.data)) throw Error();
        if (!controller.signal.aborted) setRows(data.data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [attempt, legacy]);
  function reload(text: string) {
    setRows(undefined);
    setMessage(text);
    setFailed(false);
    setAttempt((n) => n + 1);
  }
  const visible = rows?.filter(
    (r) =>
      (!state || r.state === state) &&
      [
        r.title,
        r.reference,
        r.id,
        r.kind,
        r.method,
        ...r.refunds.flatMap((c) => [
          c.reference,
          c.externalReference,
          c.reason,
        ]),
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={legacy ? "neutral" : "primary"}
          onClick={() => {
            setSearch("");
            setParams({});
            reload("");
          }}
        >
          Payments & refunds
        </Button>
        <Button
          size="sm"
          variant={legacy ? "primary" : "neutral"}
          onClick={() => {
            setSearch("");
            setParams({ manage: "1" });
          }}
        >
          {role === "dealer"
            ? "Transaction history"
            : "Manage purchase payments"}
        </Button>
      </div>
      {legacy ? (
        children
      ) : (
        <section className="space-y-5">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-heading text-2xl font-bold">
                Payments & refunds
              </h1>
              <p className="text-sm text-gray-600">
                Track rental and purchase charges, refund reviews and verified
                receipts.
              </p>
            </div>
            <Button variant="neutral" size="sm" onClick={() => reload("")}>
              <RefreshCw size={16} />
              Refresh
            </Button>
          </header>
          {message && (
            <p role="status" className="rounded-xl bg-amber-50 p-3">
              {message}
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            <input
              type="search"
              aria-label="Search payments"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={field + " flex-auto"}
              placeholder="Vehicle, type or reference…"
            />
            <select
              className={field}
              aria-label="Payment state"
              value={state}
              onChange={(e) => setState(e.target.value)}
            >
              <option value="">All payments</option>
              {["Review", "Verified", "Unverified", "Refunded"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          {failed ? (
            <p role="alert">
              Unable to load payments. Use Refresh to try again.
            </p>
          ) : !visible ? (
            <p role="status">Loading payments…</p>
          ) : !visible.length ? (
            <p className="rounded-xl border border-gray-200 p-6 text-center">
              {rows?.length ? "No matching payments." : "No payments yet."}
            </p>
          ) : (
            <div className="grid items-start gap-5 xl:grid-cols-2">
              {visible.map((row) => (
                <Review key={row.kind + row.id} row={row} reload={reload} />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
