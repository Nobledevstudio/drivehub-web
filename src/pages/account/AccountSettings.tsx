import { useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import { BadgeCheck, Building2, Camera, Clock, EyeIcon, EyeOffIcon, Lock, Mail, ShieldCheck, Trash2, UserRound } from "lucide-react";
import Button from "../../components/ui/Button";
import { api } from "../../services/api";
import UserAvatar from "../../components/ui/UserAvatar";
import {
  replaceToken,
  clearSession,
  updateUser,
  useSessionToken,
  useSessionUser,
  type SessionUser,
} from "../../services/authServices";
import { changeEmail, changePassword, removeProfilePhoto, updateProfile, uploadProfilePhoto } from "../../services/accountServices";

const inputClass =
  "w-full px-3 py-2 border border-gray-200 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 disabled:bg-gray-50 disabled:text-gray-500";
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_PHOTO = 2 * 1024 * 1024;
const MIN_PASSWORD = 6;

const errorMessage = (error: unknown, fallback: string) =>
  axios.isAxiosError(error) && typeof error.response?.data?.message === "string" ? error.response.data.message : fallback;

const roleLabel: Record<SessionUser["role"], string> = { admin: "Administrator", dealer: "Dealer", customer: "Customer" };

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="font-heading text-lg font-semibold">{title}</h2>
      {description && <p className="mt-1 text-sm text-gray-600">{description}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Field({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      {children}
      {error ? <p id={`${id}-error`} className="text-xs text-red-700">{error}</p>
        : hint && <p id={`${id}-hint`} className="text-xs text-gray-500">{hint}</p>}
    </div>
  );
}

/** Photo, name, email and role at the top of the page. */
function ProfileHeader({ user, token }: { user: SessionUser; token: string }) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<"" | "upload" | "remove">("");

  const onFile = async (file?: File) => {
    if (fileInput.current) fileInput.current.value = "";
    if (!file) return;
    if (!PHOTO_TYPES.includes(file.type)) return toast.error("Use a JPG, PNG or WebP image.");
    if (file.size > MAX_PHOTO) return toast.error("Photo must be 2 MB or smaller.");
    setBusy("upload");
    try {
      updateUser(token, await uploadProfilePhoto(file));
      toast.success("Profile photo updated.");
    } catch (error) {
      toast.error(errorMessage(error, "Photo upload failed. Try again."));
    } finally {
      setBusy("");
    }
  };

  const remove = async () => {
    setBusy("remove");
    try {
      updateUser(token, await removeProfilePhoto());
      toast.success("Profile photo removed.");
    } catch (error) {
      toast.error(errorMessage(error, "Could not remove the photo. Try again."));
    } finally {
      setBusy("");
    }
  };

  return (
    <section className="flex flex-col gap-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6 lg:sticky lg:top-4 lg:flex-col lg:items-start">
      <div className="relative self-start">
        <UserAvatar user={user} size="size-20 text-2xl" />
        {busy && (
          <span role="status" className="absolute inset-0 animate-pulse rounded-full bg-gray-200">
            <span className="sr-only">{busy === "upload" ? "Uploading photo" : "Removing photo"}</span>
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1 wrap-anywhere">
        <p className="font-heading text-xl font-bold">{user.name}</p>
        <p className="text-sm text-gray-600">{user.email}</p>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-medium">
          <span className="rounded-full bg-gray-100 px-3 py-1 text-gray-700">{roleLabel[user.role]}</span>
          {user.role === "dealer" && (user.isApproved
            ? <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-3 py-1 text-green-800"><BadgeCheck size={14} />Approved dealer</span>
            : <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-amber-900"><Clock size={14} />Awaiting approval</span>)}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 sm:flex-col lg:w-full lg:flex-row">
        <input ref={fileInput} type="file" accept={PHOTO_TYPES.join(",")} className="sr-only" id="profile-photo"
          onChange={(event) => onFile(event.target.files?.[0])} disabled={!!busy} />
        <Button variant="neutral" size="sm" disabled={!!busy} onClick={() => fileInput.current?.click()}>
          <Camera size={16} />{user.profileImage ? "Change photo" : "Upload photo"}
        </Button>
        {user.profileImage && (
          <Button variant="neutral" size="sm" disabled={!!busy} onClick={remove}>
            <Trash2 size={16} />{busy === "remove" ? "Removing…" : "Remove"}
          </Button>
        )}
      </div>
    </section>
  );
}

function PersonalDetails({ user, token }: { user: SessionUser; token: string }) {
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone ?? "");
  const [errors, setErrors] = useState<{ name?: string; phone?: string; form?: string }>({});
  const [saving, setSaving] = useState(false);

  const dirty = name.trim() !== user.name || phone.trim() !== (user.phone ?? "");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const next: typeof errors = {};
    const trimmed = name.trim();
    if (trimmed.length < 2 || trimmed.length > 60) next.name = "Enter a name between 2 and 60 characters.";
    const digits = phone.replace(/\D/g, "");
    if (phone.trim() && (!/^\+?[\d\s-]+$/.test(phone.trim()) || digits.length < 7 || digits.length > 15)) {
      next.phone = "Enter a valid phone number, e.g. +234 801 234 5678.";
    }
    setErrors(next);
    if (next.name || next.phone) return;

    setSaving(true);
    try {
      const updated = await updateProfile({ name: trimmed, phone: phone.trim() });
      updateUser(token, updated);
      setName(updated.name);
      setPhone(updated.phone ?? "");
      toast.success("Details saved.");
    } catch (error) {
      setErrors({ form: errorMessage(error, "Could not save your details. Try again.") });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Section title="Personal details" description="Shown to dealers and customers you deal with on DriveHub.">
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field id="account-name" label="Full name" error={errors.name}>
          <input id="account-name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)}
            maxLength={60} className={inputClass} aria-invalid={!!errors.name} aria-describedby={errors.name ? "account-name-error" : undefined} />
        </Field>
        <Field id="account-phone" label="Phone number" hint="Optional. Include the country code." error={errors.phone}>
          <input id="account-phone" type="tel" autoComplete="tel" placeholder="+234 801 234 5678" value={phone}
            onChange={(e) => setPhone(e.target.value)} maxLength={20} className={inputClass}
            aria-invalid={!!errors.phone} aria-describedby={errors.phone ? "account-phone-error" : "account-phone-hint"} />
        </Field>
        {user.role !== "admin" && (
          <div className="sm:col-span-2">
            <Field id="account-email" label="Email address" hint="Your email is used to sign in. Contact support to change it.">
              <input id="account-email" type="email" value={user.email} disabled className={inputClass} aria-describedby="account-email-hint" />
            </Field>
          </div>
        )}
        {errors.form && <p role="alert" className="text-sm text-red-700 sm:col-span-2">{errors.form}</p>}
        <div className="flex gap-3 sm:col-span-2">
          <Button type="submit" size="sm" disabled={!dirty || saving}>{saving ? "Saving…" : "Save changes"}</Button>
          {dirty && !saving && (
            <Button variant="neutral" size="sm" onClick={() => { setName(user.name); setPhone(user.phone ?? ""); setErrors({}); }}>Cancel</Button>
          )}
        </div>
      </form>
    </Section>
  );
}

/** Dealers only: business name and location from sign-up. Both required. */
function BusinessDetails({ user, token }: { user: SessionUser; token: string }) {
  const [businessName, setBusinessName] = useState(user.businessName ?? "");
  const [location, setLocation] = useState(user.location ?? "");
  const [errors, setErrors] = useState<{ businessName?: string; location?: string; form?: string }>({});
  const [saving, setSaving] = useState(false);

  const dirty = businessName.trim() !== (user.businessName ?? "") || location.trim() !== (user.location ?? "");
  const check = (value: string) => value.trim().length >= 2 && value.trim().length <= 100;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const next: typeof errors = {};
    if (!check(businessName)) next.businessName = "Enter your business name (2 to 100 characters).";
    if (!check(location)) next.location = "Enter your business location (2 to 100 characters).";
    setErrors(next);
    if (next.businessName || next.location) return;

    setSaving(true);
    try {
      const updated = await updateProfile({ businessName: businessName.trim(), location: location.trim() });
      updateUser(token, updated);
      setBusinessName(updated.businessName ?? "");
      setLocation(updated.location ?? "");
      toast.success("Business details saved.");
    } catch (error) {
      setErrors({ form: errorMessage(error, "Could not save your business details. Try again.") });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Section title="Business details" description="Shown to customers on your listings and reviewed by admins. Your business phone is your phone number on the Profile tab.">
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field id="account-business" label="Business name" error={errors.businessName}>
          <input id="account-business" autoComplete="organization" value={businessName} onChange={(e) => setBusinessName(e.target.value)}
            maxLength={100} placeholder="e.g. Obi Motors" className={inputClass}
            aria-invalid={!!errors.businessName} aria-describedby={errors.businessName ? "account-business-error" : undefined} />
        </Field>
        <Field id="account-location" label="Business location" error={errors.location}>
          <input id="account-location" autoComplete="address-level2" value={location} onChange={(e) => setLocation(e.target.value)}
            maxLength={100} placeholder="e.g. Ikeja, Lagos" className={inputClass}
            aria-invalid={!!errors.location} aria-describedby={errors.location ? "account-location-error" : undefined} />
        </Field>
        {errors.form && <p role="alert" className="text-sm text-red-700 sm:col-span-2">{errors.form}</p>}
        <div className="flex gap-3 sm:col-span-2">
          <Button type="submit" size="sm" disabled={!dirty || saving}>{saving ? "Saving…" : "Save changes"}</Button>
          {dirty && !saving && (
            <Button variant="neutral" size="sm" onClick={() => { setBusinessName(user.businessName ?? ""); setLocation(user.location ?? ""); setErrors({}); }}>Cancel</Button>
          )}
        </div>
      </form>
    </Section>
  );
}

/** Admins only: change the sign-in email after re-entering the password. */
function EmailForm({ user, token }: { user: SessionUser; token: string }) {
  const [editing, setEditing] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [saving, setSaving] = useState(false);

  const close = () => { setEditing(false); setEmail(""); setPassword(""); setErrors({}); };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const next = email.trim().toLowerCase();
    const found: typeof errors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(next)) found.email = "Enter a valid email address.";
    else if (next === user.email) found.email = "That is already your email address.";
    if (!password) found.password = "Enter your current password.";
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      updateUser(token, await changeEmail(next, password));
      toast.success(`Sign-in email changed to ${next}.`);
      close();
    } catch (error) {
      const message = errorMessage(error, "Could not change your email. Try again.");
      const status = axios.isAxiosError(error) ? error.response?.status : undefined;
      setErrors(status === 403 ? { password: message } : status === 409 || status === 400 ? { email: message } : { form: message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Section title="Sign-in email" description="You sign in to DriveHub with this address.">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex min-w-0 items-center gap-2 font-medium wrap-anywhere"><Mail size={18} className="shrink-0 text-gray-500" />{user.email}</p>
        {!editing && <Button variant="neutral" size="sm" onClick={() => setEditing(true)}>Change email</Button>}
      </div>
      {editing && (
        <form onSubmit={submit} noValidate className="mt-5 space-y-4 border-t border-gray-100 pt-5 sm:max-w-md">
          <Field id="email-next" label="New email address" error={errors.email}>
            <input id="email-next" type="email" autoComplete="email" value={email} autoFocus
              onChange={(e) => setEmail(e.target.value)} className={inputClass}
              aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-next-error" : undefined} />
          </Field>
          <Field id="email-password" label="Current password" hint="Required to confirm it's you." error={errors.password}>
            <input id="email-password" type="password" autoComplete="current-password" value={password}
              onChange={(e) => setPassword(e.target.value)} className={inputClass}
              aria-invalid={!!errors.password} aria-describedby={errors.password ? "email-password-error" : "email-password-hint"} />
          </Field>
          <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
            Check the address carefully: it isn't verified, and you'll use it to sign in from now on.
          </p>
          {errors.form && <p role="alert" className="text-sm text-red-700">{errors.form}</p>}
          <div className="flex gap-3">
            <Button type="submit" size="sm" disabled={saving}>{saving ? "Saving…" : "Change email"}</Button>
            <Button variant="neutral" size="sm" onClick={close} disabled={saving}>Cancel</Button>
          </div>
        </form>
      )}
    </Section>
  );
}

function PasswordForm({ token }: { token: string }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [visible, setVisible] = useState(false);
  const [errors, setErrors] = useState<{ current?: string; next?: string; confirm?: string; form?: string }>({});
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const found: typeof errors = {};
    if (!current) found.current = "Enter your current password.";
    if (next.length < MIN_PASSWORD) found.next = `Use at least ${MIN_PASSWORD} characters.`;
    else if (next === current) found.next = "Choose a password different from your current one.";
    if (confirm !== next) found.confirm = "Passwords don't match.";
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      const result = await changePassword(current, next);
      replaceToken(token, result.token, result.user);
      setCurrent(""); setNext(""); setConfirm("");
      toast.success(result.message || "Password changed.");
    } catch (error) {
      const message = errorMessage(error, "Could not change your password. Try again.");
      setErrors(axios.isAxiosError(error) && error.response?.status === 403 ? { current: message } : { form: message });
    } finally {
      setSaving(false);
    }
  };

  const type = visible ? "text" : "password";
  const describe = (key: "current" | "next" | "confirm", hint?: boolean) =>
    errors[key] ? `password-${key}-error` : hint ? `password-${key}-hint` : undefined;

  return (
    <Section title="Password" description="Changing your password signs you out on all other devices.">
      <form onSubmit={submit} noValidate className="space-y-4 sm:max-w-md">
        <Field id="password-current" label="Current password" error={errors.current}>
          <input id="password-current" type={type} autoComplete="current-password" value={current}
            onChange={(e) => setCurrent(e.target.value)} className={inputClass} aria-invalid={!!errors.current} aria-describedby={describe("current")} />
        </Field>
        <Field id="password-next" label="New password" hint={`At least ${MIN_PASSWORD} characters.`} error={errors.next}>
          <input id="password-next" type={type} autoComplete="new-password" value={next}
            onChange={(e) => setNext(e.target.value)} className={inputClass} aria-invalid={!!errors.next} aria-describedby={describe("next", true)} />
        </Field>
        <Field id="password-confirm" label="Confirm new password" error={errors.confirm}>
          <input id="password-confirm" type={type} autoComplete="new-password" value={confirm}
            onChange={(e) => setConfirm(e.target.value)} className={inputClass} aria-invalid={!!errors.confirm} aria-describedby={describe("confirm")} />
        </Field>
        <button type="button" onClick={() => setVisible((v) => !v)}
          className="inline-flex items-center gap-2 rounded text-sm text-gray-700 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400">
          {visible ? <EyeOffIcon size={16} /> : <EyeIcon size={16} />}{visible ? "Hide passwords" : "Show passwords"}
        </button>
        {errors.form && <p role="alert" className="text-sm text-red-700">{errors.form}</p>}
        <div>
          <Button type="submit" size="sm" disabled={saving || !current || !next || !confirm}>
            <ShieldCheck size={16} />{saving ? "Updating…" : "Update password"}
          </Button>
        </div>
      </form>
    </Section>
  );
}

function EndSessions({token}:{token:string}) {
  const [confirm,setConfirm] = useState(false);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  async function end() {
    setBusy(true);
    try {
      await api.post("/auth/logout-all",{}, {timeout:15000});
      clearSession(token);
      window.location.replace("/login");
    } catch {
      setError("Could not confirm sign-out. Please try again.");
      setBusy(false);
    }
  }
  return <Section title="Signed-in devices" description="End all DriveHub sessions, including this one. You’ll need your password to sign in again.">
    {confirm ? <div className="flex flex-wrap gap-3">
      <Button disabled={busy} onClick={end}>{busy?"Signing out…":"Confirm sign out everywhere"}</Button>
      <Button disabled={busy} variant="neutral" onClick={()=>setConfirm(false)}>Cancel</Button>
    </div> : <Button variant="neutral" onClick={()=>setConfirm(true)}>Sign out of all devices</Button>}
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
  </Section>;
}

type TabId = "profile" | "business" | "security";

const tabMeta: Record<TabId, { label: string; Icon: typeof UserRound }> = {
  profile: { label: "Profile", Icon: UserRound },
  business: { label: "Business", Icon: Building2 },
  security: { label: "Security", Icon: Lock },
};

/**
 * Account page shared by customers (/customer/profile), dealers (/dealer/profile) and admins (/admin/settings).
 * One tab of forms shows at a time to keep the page short; the open tab is kept in ?tab= so reloads and links keep it.
 */
export default function AccountSettings() {
  const user = useSessionUser();
  const token = useSessionToken();
  const [params, setParams] = useSearchParams();
  const tabRefs = useRef<Partial<Record<TabId, HTMLButtonElement | null>>>({});
  if (!user || !token) return null; // ProtectedRoute redirects signed-out visitors

  const tabs: TabId[] = user.role === "dealer" ? ["profile", "business", "security"] : ["profile", "security"];
  const requested = params.get("tab") as TabId | null;
  const active: TabId = requested && tabs.includes(requested) ? requested : "profile";

  const select = (tab: TabId, focus = false) => {
    setParams(tab === "profile" ? {} : { tab }, { replace: true });
    if (focus) tabRefs.current[tab]?.focus();
  };

  // Arrow keys, Home and End move between tabs (WAI-ARIA tabs pattern).
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const index = tabs.indexOf(active);
    const moves: Record<string, number> = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1 };
    if (!(event.key in moves)) return;
    event.preventDefault();
    select(tabs[(moves[event.key] + tabs.length) % tabs.length], true);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <h1 className="font-heading text-2xl font-bold">Account settings</h1>
        <p className="mt-1 text-sm text-gray-600">Manage your profile, contact details and password.</p>
      </header>
      {/* Stacked on small screens; profile card beside the forms from lg (1024px). */}
      <div className="grid items-start gap-6 lg:grid-cols-[18rem_minmax(0,1fr)] xl:grid-cols-[20rem_minmax(0,1fr)]">
        <ProfileHeader user={user} token={token} />
        <div className="min-w-0 space-y-4">
          <div role="tablist" aria-label="Account settings sections" className="flex gap-1 overflow-x-auto rounded-xl border border-gray-200 bg-gray-50 p-1">
            {tabs.map((tab) => {
              const { label, Icon } = tabMeta[tab];
              const selected = tab === active;
              return (
                <button
                  key={tab}
                  ref={(node) => { tabRefs.current[tab] = node; }}
                  type="button"
                  role="tab"
                  id={`account-tab-${tab}`}
                  aria-selected={selected}
                  aria-controls={`account-panel-${tab}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => select(tab)}
                  onKeyDown={onKeyDown}
                  className={`inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                    selected ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  <Icon size={16} aria-hidden="true" />{label}
                </button>
              );
            })}
          </div>

          {/* All panels stay mounted (inactive ones hidden) so unsaved edits survive switching tabs. */}
          {tabs.map((tab) => (
            <div key={tab} role="tabpanel" id={`account-panel-${tab}`} aria-labelledby={`account-tab-${tab}`}
              hidden={tab !== active} className="space-y-6">
              {tab === "profile" && <PersonalDetails key={user.id} user={user} token={token} />}
              {tab === "business" && <BusinessDetails key={user.id} user={user} token={token} />}
              {tab === "security" && <>
                {user.role === "admin" && <EmailForm user={user} token={token} />}
                <PasswordForm token={token} />
                <EndSessions token={token} />
              </>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
