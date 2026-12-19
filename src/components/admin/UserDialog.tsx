import { api } from "../../services/api";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";
import type { User } from "../../pages/admin/Users";
import { deleteUser, saveUser } from "../../services/adminServices";
import Button from "../ui/Button";

export type UserDialogState = { mode: "create"; user?: never } |
  { mode: "view" | "edit" | "delete"; user: User };

interface Props {
  state: UserDialogState;
  onClose: () => void;
  onSaved: (user: User, removed: boolean) => void;
}

const titles = { create: "Add New User", view: "User Details", edit: "Edit User", delete: "Delete User" };
const field = "mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100 disabled:bg-gray-50";

export default function UserDialog({ state: { mode, user }, onClose, onSaved }: Props) {
  const [decision,setDecision] = useState<"approve"|"decline">();
  const review = mode==="view" && user.role==="dealer" && user.status==="pending";
  const dialog = useRef<HTMLDialogElement>(null);
  const [role, setRole] = useState<User["role"]>(user?.role ?? "customer");
  const [status, setStatus] = useState<User["status"]>(user?.status ?? "active");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || (mode === "view" && (!review || !decision))) return;
    const data = new FormData(event.currentTarget);
    const read = (key: string) => String(data.get(key) ?? "");
    setError("");
    setBusy(true);
    try {
      if (mode === "view" && decision) {
        const {data} = await api.patch("/admin/users/approve-dealer/"+user._id, {decision, reason:read("reason"), updatedAt:user.updatedAt});
        onSaved(data.user,false);
        toast.success(decision==="approve" ? "Dealer approved" : "Application declined");
      } else if (mode === "delete") {
        await deleteUser(user._id);
        onSaved(user, true);
        toast.success("User deleted");
      } else {
        const saved = await saveUser({
          name: read("name"), email: read("email"), phone: read("phone"), role, status,
          ...(role==="dealer" && status==="pending" && {businessName:read("businessName"),registrationNumber:read("registrationNumber"),location:read("location")}),
          ...(mode === "create" ? { password: read("password") } : {}),
        }, user?._id);
        onSaved(saved, false);
        toast.success(mode === "create" ? "User created" : "User updated");
      }
    } catch (err) {
      setError((axios.isAxiosError(err) && err.response?.data?.message) ||
        "Could not complete the request. Check your connection and try again.");
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} aria-labelledby="user-dialog-title" onCancel={event => {
      event.preventDefault();
      if (!busy) onClose();
    }} className="m-auto max-h-[90dvh] w-[min(94vw,30rem)] overflow-y-auto rounded-2xl bg-white p-6 text-gray-900 shadow-xl backdrop:bg-black/40">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 id="user-dialog-title" className="font-heading text-xl font-bold">{review ? "Review dealer application" : titles[mode]}</h2>
        <button type="button" disabled={busy} onClick={onClose} aria-label="Close" className="rounded-lg p-2 hover:bg-gray-100"><X size={18} /></button>
      </div>
      <form onSubmit={submit} className="space-y-5 text-sm">
        {mode === "view" ? (
          <dl className="divide-y divide-gray-100">
            {Object.entries({
              Name: user.name, Email: user.email, Phone: user.phone || "Not provided",
              ...(user.role === "dealer" ? {Business:user.businessName || "Not provided", Registration:user.registrationNumber || "Not provided", Location:user.location || "Not provided"} : {}),
              Role: user.role, Status: user.status, Joined: new Date(user.joinedDate).toLocaleString(),
              ...(user.dealerReview?.at ? {"Last review":(user.dealerReview.decision==="approve"?"Approved":"Declined")+" · "+new Date(user.dealerReview.at).toLocaleDateString(), ...user.dealerReview.reason && {Reason:user.dealerReview.reason}} : {}),
              "User ID": user._id,
            }).map(([key, value]) => (
              <div key={key} className="grid grid-cols-[5rem_1fr] gap-3 py-3">
                <dt className="text-gray-500">{key}</dt>
                <dd className="wrap-anywhere font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        ) : mode === "delete" ? (
          <p className="wrap-anywhere leading-6">Permanently delete <strong>{user.name}</strong> ({user.email})? This cannot be undone.</p>
        ) : (
          <fieldset disabled={busy} className="grid gap-4 font-medium">
            <label>Full name<input name="name" defaultValue={user?.name} required maxLength={120} className={field} /></label>
            <label>Email address<input type="email" name="email" defaultValue={user?.email} required className={field} /></label>
            <label>Phone {role==="dealer" && status==="pending"?"":"(optional)"}<input type="tel" name="phone" required={role==="dealer" && status==="pending"} defaultValue={user?.phone} maxLength={30} className={field} /></label>
            {mode === "create" && <label>Password<input type="password" name="password" autoComplete="new-password" required minLength={6} placeholder="At least 6 characters" className={field} /></label>}
            <div className="grid grid-cols-2 gap-3">
              <label>Role<select disabled={mode === "edit"} className={field} value={role} onChange={e => {
                setRole(e.target.value as User["role"]);
                setStatus(e.target.value === "dealer" ? "pending" : "active");
              }}>
                <option value="customer">Customer</option><option value="dealer">Dealer</option>
              </select></label>
              <label>Status<select className={field} value={status} onChange={e => setStatus(e.target.value as User["status"])}>
                {(role!=="dealer" || user?.status==="active") && <option value="active">Active</option>}
                {role === "dealer" && <option value="pending">Pending</option>}
                <option value="inactive">Inactive</option><option value="banned">Banned</option>
              </select></label>
            </div>
            {role === "dealer" && status==="pending" && <>
              <label>Business name<input className={field} name="businessName" required defaultValue={user?.businessName} maxLength={100}/></label>
              <label>Business registration number<input className={field} name="registrationNumber" required defaultValue={user?.registrationNumber} maxLength={40}/></label>
              <label>Business location<input className={field} name="location" required defaultValue={user?.location} maxLength={100}/></label>
              <p className="font-normal text-gray-600">Pending dealers require a separate review. Open Review dealer in the user actions menu.</p>
            </>}
          </fieldset>
        )}
        {review && <fieldset disabled={busy} className="space-y-3 rounded-xl bg-amber-50 p-4">
          <p>Check the business details and contact information before granting dealer access.</p>
          {!decision ? <div className="flex flex-wrap gap-2">
            <Button size="sm" disabled={!user.registrationNumber || !user.businessName || !user.location || !user.phone} onClick={()=>setDecision("approve")}>Approve</Button>
            <Button size="sm" variant="neutral" onClick={()=>setDecision("decline")}>Decline</Button>
          </div> : <>
            {decision==="decline" ? <label>Reason for declining<textarea name="reason" className={field} maxLength={300} required/></label> :
              <p className="font-semibold">Allow this dealer to sign in and submit vehicles?</p>}
            <div className="flex flex-wrap gap-2">
              <Button type="submit" size="sm">{busy?"Saving…":decision==="approve"?"Confirm approval":"Confirm decline"}</Button>
              <Button size="sm" variant="neutral" onClick={()=>setDecision(undefined)}>Back</Button>
            </div>
          </>}
        </fieldset>}
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <div className="flex flex-wrap justify-end gap-3 border-t border-gray-100 pt-4">
          <Button size="sm" variant="outline" disabled={busy} onClick={onClose}>{mode === "view" ? "Close" : "Cancel"}</Button>
          {mode === "delete" ? (
            <button type="submit" disabled={busy} className="rounded-lg bg-red-600 px-4 py-2 font-medium text-white hover:bg-red-700 disabled:opacity-60">{busy ? "Deleting..." : "Delete User"}</button>
          ) : mode !== "view" && (
            <Button size="sm" type="submit" disabled={busy}>{busy ? "Saving..." : mode === "create" ? "Create User" : "Save Changes"}</Button>
          )}
        </div>
      </form>
    </dialog>
  );
}
