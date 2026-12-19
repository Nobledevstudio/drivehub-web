import { saveSession, type SessionUser } from "../../services/authServices";
import Button from "../ui/Button";
import { Link, useNavigate } from "react-router-dom"
import RoleSelect from "../RoleSelect"
import { Building2, EyeIcon, EyeOffIcon, LockIcon, MailIcon, MapPin, Phone, User } from "lucide-react"
import { useState, type ChangeEvent } from "react";
import { assets } from "../../assets/asset";
import axios from "axios";
import { api } from "../../services/api";
import toast from "react-hot-toast";

export interface RegisterResponse {
  success: boolean;
  user: SessionUser;
  token?: string;
}

type RegisterFormData = {
  name: string,
  email: string,
  password: string
  role: string
}

type DealerDetails = { businessName: string; phone: string; location: string; registrationNumber:string };


const inputClass = "w-full pl-10 pr-4 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-400";

const SignUpForm = () => {

  const [passwordVisible, setPasswordVisible] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"customer" | "dealer" | "">("");
  const [busy, setBusy] = useState(false);
  // Dealers sign up in two steps (account, then business) to keep each screen short. Customers have one.
  const [step, setStep] = useState<1 | 2>(1);
  const twoStep = role === "dealer";
  // Kept if someone switches role back and forth; only sent for dealer sign-ups.
  const [dealer, setDealer] = useState<DealerDetails>({ businessName: "", phone: "", location: "", registrationNumber:"" });
  const setDealerField = (field: keyof DealerDetails) => (e: ChangeEvent<HTMLInputElement>) =>
    setDealer((current) => ({ ...current, [field]: e.target.value }));

  const navigate = useNavigate()


  const handleRegister = async (formData: RegisterFormData) => {
    if (busy) return;
    if (!formData.role) {
      toast.error("Please select an account type");
      return;
    }

    setBusy(true);
    try {
      const res = await api.post<RegisterResponse>('/auth/register', {
        name: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password,
        role: formData.role,
        ...(formData.role === "dealer" && {
          businessName: dealer.businessName.trim(),
          registrationNumber: dealer.registrationNumber.trim(),
          phone: dealer.phone.trim(),
          location: dealer.location.trim(),
        }),
      })

      const { user, token } = res.data

      // Dealers wait for an admin; customers go straight in.
      if (user.role === "dealer" && !user.isApproved) {
        navigate("/pending-approval", {
          state: { from: "signup", name: user.name, email: user.email, businessName: user.businessName, phone: user.phone, location: user.location },
        });
        return;
      }

      if (!token) throw new Error("Please sign in to continue.");
      saveSession({ user, token }, true)

      const routes: Record<string, string> = {
        dealer: "/dealer/dashboard",
        admin: "/admin/dashboard",
        customer: "/customer/dashboard",
      }

      toast.success("Registration successful");

      navigate(routes[user.role] || "/");

    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        const message: string = error.response?.data?.message || "Registration failed. Please try again.";
        toast.error(message)
        // Email and password problems are fixed on step 1; business problems stay on step 2.
        if (formData.role === "dealer" && !/business|phone/i.test(message)) setStep(1);
      }
      else {
        console.error(error);
        toast.error("Something went wrong");
      }
    } finally {
      setBusy(false);
    }

  }


  return (
    <div className="w-full max-w-sm mx-auto px-4 sm:px-0">
      {/* Header */}
      <div className="md:hidden flex items-center justify-center mb-4">
        <Link to="/">
          <img
            className="w-40 z-10"
            src={assets.logo}
            alt="Drive Hub Logo"
          />
        </Link>

      </div>
      <h1 className="text-3xl font-semibold font-heading">Create Your Account</h1>
      <p className="text-gray-600 text-sm mt-1">
        Join DriveHub in a few easy steps
      </p>

      {/* Form */}
      <form onSubmit={(e) => {
        e.preventDefault();
        if (twoStep && step === 1) { setStep(2); return; } // the browser has checked step 1's required fields
        handleRegister({ name, email, password, role })
      }}
        className="mt-2 space-y-2">

        {twoStep && (
          <p className="pt-2 text-xs font-medium uppercase tracking-wide text-brand-text" aria-live="polite">
            Step {step} of 2 · {step === 1 ? "Your account" : "Your business"}
          </p>
        )}

        {step === 1 && <>
        <RoleSelect role={role} setRole={setRole} />

        {/* Full name */}
        <div className="flex flex-col pt-2">
          <label htmlFor="signup-name" className="text-sm font-medium">
            Full name
          </label>

          <div className="relative mt-1">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} aria-hidden="true" />
            <input
              id="signup-name"
              type="text"
              autoComplete="name"
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your full name"
              className={inputClass}
              required
            />
          </div>
        </div>

        {/* Email */}
        <div className="flex flex-col pt-1">
          <label htmlFor="signup-email" className="text-sm font-medium">
            Email address
          </label>

          <div className="relative mt-1">
            <MailIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} aria-hidden="true" />
            <input
              id="signup-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              className={inputClass}
              required
            />
          </div>
        </div>

        {/* Password */}
        <div className="flex flex-col pt-1">
          <label htmlFor="signup-password" className="text-sm font-medium">
            Password
          </label>

          <div className="relative mt-1">
            <LockIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} aria-hidden="true" />
            <input
              id="signup-password"
              type={passwordVisible ? "text" : "password"}
              autoComplete="new-password"
              minLength={6}
              maxLength={72}
              aria-describedby="signup-password-hint"
              placeholder="Create a password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full pl-10 pr-11 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-400"
              required
            />
            <button
              type="button"
              onClick={() => setPasswordVisible(!passwordVisible)}
              aria-label={passwordVisible ? "Hide password" : "Show password"}
              aria-pressed={passwordVisible}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-gray-400 hover:text-gray-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              {passwordVisible ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
            </button>
          </div>
          <p id="signup-password-hint" className="mt-1 text-xs text-gray-500">At least 6 characters.</p>
        </div>

        </>}

        {/* Dealer application details (step 2), reviewed by an admin before approval */}
        {twoStep && step === 2 && (
          <fieldset className="mt-3 space-y-3 rounded-md border border-amber-200 bg-amber-50/50 p-4">
            <legend className="px-1 text-sm font-semibold">Business details</legend>
            <p className="-mt-1 text-xs text-gray-600">An admin reviews these before approving your dealer account.</p>

            <div className="flex flex-col">
              <label htmlFor="signup-business" className="text-sm font-medium">Business name</label>
              <div className="relative mt-1">
                <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} aria-hidden="true" />
                <input id="signup-business" type="text" autoFocus autoComplete="organization" minLength={2} maxLength={100} required
                  value={dealer.businessName} onChange={setDealerField("businessName")}
                  placeholder="e.g. Obi Motors" className={`${inputClass} bg-white`} />
              </div>
            </div>

            <label className="block text-sm font-medium">Business registration number
              <input required minLength={3} maxLength={40} autoComplete="off" placeholder="e.g. RC1234567"
                value={dealer.registrationNumber} onChange={setDealerField("registrationNumber")}
                className="mt-1 w-full rounded-md border border-gray-200 bg-white px-3 py-2 font-normal focus:ring-2 focus:ring-amber-400"/>
            </label>
            <div className="flex flex-col">
              <label htmlFor="signup-phone" className="text-sm font-medium">Business phone</label>
              <div className="relative mt-1">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} aria-hidden="true" />
                <input id="signup-phone" type="tel" autoComplete="tel" inputMode="tel" maxLength={20} required
                  pattern="\+?[\d\s\-]{7,20}" title="Digits, spaces, dashes and an optional leading +"
                  value={dealer.phone} onChange={setDealerField("phone")}
                  placeholder="+234 801 234 5678" className={`${inputClass} bg-white`} />
              </div>
            </div>

            <div className="flex flex-col">
              <label htmlFor="signup-location" className="text-sm font-medium">Business location</label>
              <div className="relative mt-1">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} aria-hidden="true" />
                <input id="signup-location" type="text" autoComplete="address-level2" minLength={2} maxLength={100} required
                  value={dealer.location} onChange={setDealerField("location")}
                  placeholder="e.g. Ikeja, Lagos" className={`${inputClass} bg-white`} />
              </div>
            </div>
          </fieldset>
        )}

        {/* Submit */}
        <div className="pt-2">
          {twoStep && step === 1 ? (
            <Button type="submit" size="sm" fullWidth>Continue</Button>
          ) : (
            <div className="flex gap-3">
              {twoStep && (
                <Button variant="neutral" size="sm" disabled={busy} onClick={() => setStep(1)}>Back</Button>
              )}
              <Button type="submit" size="sm" fullWidth disabled={busy}>
                {busy ? "Creating account…" : "Sign Up"}
              </Button>
            </div>
          )}
        </div>

        {/* Sign in */}
        <p className="text-sm text-center pt-2">
          Already have an account?{" "}
          <Link to="/login" className="font-medium text-brand-text hover:underline">
            Sign In
          </Link>
        </p>
        <p className="text-gray-600 text-center text-xs">
          &copy; 2026 DriveHub. All rights reserved.
        </p>
      </form>
    </div>
  )
}

export default SignUpForm
