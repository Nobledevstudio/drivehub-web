import { Link, useLocation } from "react-router-dom";
import { Building2, Check, Clock, Mail, MapPin, Phone, Store } from "lucide-react";
import { assets } from "../assets/asset";
import { buttonClasses } from "../components/ui/buttonStyles";

/** Sent by SignUpForm (full application) or LoginForm (email only). Either may be missing on a direct visit. */
type PendingState = {
  from?: "signup" | "login";
  name?: string;
  email?: string;
  businessName?: string;
  phone?: string;
  location?: string;
};

const steps = [
  { title: "Application received", text: "Your dealer account has been created.", state: "done" },
  { title: "Admin review", text: "An admin checks your business details.", state: "current" },
  { title: "Start listing", text: "Sign in to reach your dealer dashboard and add vehicles.", state: "next" },
] as const;

/**
 * Status page for dealers awaiting approval. There is no session (pending dealers cannot sign in)
 * and no approval email yet, so the page tells dealers to sign in again later rather than promising a notification.
 */
const PendingApproval = () => {
  const state = (useLocation().state ?? {}) as PendingState;
  const firstName = state.name?.trim().split(/\s+/)[0];
  const details = [
    { label: "Business", value: state.businessName, Icon: Building2 },
    { label: "Location", value: state.location, Icon: MapPin },
    { label: "Phone", value: state.phone, Icon: Phone },
    { label: "Email", value: state.email, Icon: Mail },
  ].filter((item) => item.value);

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-10 sm:py-16">
      <div className="mx-auto w-full max-w-lg">
        <Link to="/" className="mx-auto mb-8 block w-fit rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400">
          <img src={assets.logo} alt="DriveHub home" className="w-36" />
        </Link>

        <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8" aria-labelledby="pending-title">
          <div className="mx-auto grid size-14 place-items-center rounded-full bg-amber-50 text-brand-text">
            <Clock size={28} aria-hidden="true" />
          </div>
          <h1 id="pending-title" className="mt-4 text-center font-heading text-2xl font-bold">
            {state.from === "signup" ? `Thanks${firstName ? `, ${firstName}` : ""}! Your application is in` : "Your dealer account is under review"}
          </h1>
          <p className="mt-2 text-center text-sm text-gray-600">
            {state.from === "login"
              ? "You can't sign in until an admin approves your account."
              : "An admin will review your dealer account before you can sign in and list vehicles."}
          </p>

          {/* Progress */}
          <ol className="mt-8 space-y-0" aria-label="Approval progress">
            {steps.map((step, index) => (
              <li key={step.title} className="relative flex gap-4 pb-6 last:pb-0" aria-current={step.state === "current" ? "step" : undefined}>
                {index < steps.length - 1 && <span aria-hidden="true" className="absolute left-4 top-9 -bottom-0 w-px bg-gray-200" />}
                <span aria-hidden="true" className={`relative grid size-8 shrink-0 place-items-center rounded-full text-sm font-semibold ${
                  step.state === "done" ? "bg-green-600 text-white"
                    : step.state === "current" ? "bg-brand text-on-brand ring-4 ring-amber-100"
                    : "border border-gray-300 bg-white text-gray-500"}`}>
                  {step.state === "done" ? <Check size={16} /> : index + 1}
                </span>
                <div className="min-w-0 pt-1">
                  <p className={`font-medium ${step.state === "next" ? "text-gray-500" : "text-gray-900"}`}>
                    {step.title}
                    <span className="sr-only">{step.state === "done" ? " (done)" : step.state === "current" ? " (in progress)" : " (not started)"}</span>
                  </p>
                  <p className="text-sm text-gray-500">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>

          {/* What was submitted, when we have it */}
          {details.length > 0 && (
            <div className="mt-8 rounded-xl bg-gray-50 p-4">
              <h2 className="flex items-center gap-2 text-sm font-semibold"><Store size={16} aria-hidden="true" />Your details</h2>
              <dl className="mt-3 space-y-2 text-sm">
                {details.map(({ label, value, Icon }) => (
                  <div key={label} className="flex items-start gap-3">
                    <Icon size={16} className="mt-0.5 shrink-0 text-gray-400" aria-hidden="true" />
                    <dt className="sr-only">{label}</dt>
                    <dd className="min-w-0 wrap-anywhere text-gray-700">{value}</dd>
                  </div>
                ))}
              </dl>
              {state.from === "signup" && (
                <p className="mt-3 text-xs text-gray-500">Once approved, you can update these in Account settings.</p>
              )}
            </div>
          )}

          <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
            <p className="font-medium">What happens next</p>
            <p className="mt-1">We don't send an approval email yet. Try signing in again later: once you're approved, you'll go straight to your dealer dashboard.</p>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link to="/login" className={buttonClasses({ fullWidth: true })}>Try signing in</Link>
            <Link to="/listings" className={buttonClasses({ variant: "neutral", fullWidth: true })}>Browse cars</Link>
          </div>
        </section>
      </div>
    </main>
  );
};

export default PendingApproval;
