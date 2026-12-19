import Button from "../ui/Button";
import { EyeIcon, EyeOffIcon, LockIcon, MailIcon } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { assets } from "../../assets/asset";
import { api } from "../../services/api";
import axios from "axios";
import toast from "react-hot-toast";
import { saveSession, type Session } from "../../services/authServices";

const LoginForm = () => {
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { state } = useLocation();

  async function handleLogin() {
    if (loading) return;
    setLoading(true);
    setError("");
    try {
      const { data } = await api.post<Session>("/auth/login", {
        email: email.trim(),
        password,
      }, { timeout: 15000 });
      saveSession(data, remember);
      const target = state?.returnTo;
      const resume = data.user.role === "customer" && typeof target === "string" &&
        /^\/car\/[a-z0-9_-]+(?:\/(?:book(?:\/checkout)?|inspection|contact-dealer))?(?:\?[^#]*)?$/i.test(target);
      navigate(resume ? target : `/${data.user.role}/dashboard`, {
        replace: true, state: resume && state.saveVehicle ? { saveVehicle: true } : null,
      });
      toast.success("Login successful");
    } catch (err) {
      // A dealer awaiting approval gets the status page rather than an error.
      if (axios.isAxiosError(err) && err.response?.data?.code === "PENDING_APPROVAL") {
        navigate("/pending-approval", { state: { from: "login", email: email.trim() } });
        return;
      }
      setError(axios.isAxiosError(err)
        ? err.response?.data?.message || "Unable to sign in. Check your connection and try again."
        : "Unable to save your session. Check your browser settings.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-sm mx-auto px-4 sm:px-0">
      {/* Header */}
      <div className="md:hidden flex items-center justify-start mb-4">
        <Link to="/">
          <img
            className="w-40 z-10"
            src={assets.logo}
            alt="Drive Hub Logo"
          />
        </Link>

      </div>
      <h1 className="text-3xl font-semibold font-heading">Welcome Back</h1>
      <p className="text-gray-600 text-sm mt-1">
        Sign in to your DriveHub account
      </p>

      {/* Form */}
      <form
        className="mt-6 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();

          void handleLogin();
        }}
      >
        {/* Email */}
        <div className="flex flex-col">
          <label htmlFor="email" className="text-sm font-medium">
            Email address
          </label>

          <div className="relative mt-1">
            <MailIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              id="email"
              autoComplete="username"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-400"
              required
            />
          </div>
        </div>

        {/* Password */}
        <div className="flex flex-col">
          <label htmlFor="password" className="text-sm font-medium">
            Password
          </label>

          <div className="relative mt-1">
            <LockIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              id="password"
              autoComplete="current-password"
              type={passwordVisible ? "text" : "password"}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-400"
              required
            />
            <button
              type="button"
              aria-label={passwordVisible ? "Hide password" : "Show password"}
              onClick={() => setPasswordVisible(!passwordVisible)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
            >
              {passwordVisible ? (
                <EyeIcon size={18} />
              ) : (
                <EyeOffIcon size={18} />
              )}
            </button>
          </div>
        </div>

        {/* Options */}
        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" id="remember" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
            Remember me
          </label>

          <Link
            to="/forgot-password"
            className="text-amber-600 hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        {/* Submit */}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <Button type="submit" size="sm" fullWidth disabled={loading} aria-busy={loading}>
          {loading ? "Signing in..." : "Sign In"}
        </Button>

        {/* Divider */}
        <div className="flex items-center gap-2 text-gray-400 text-sm">
          <div className="flex-1 h-px bg-gray-200" />
          or continue with
          <div className="flex-1 h-px bg-gray-200" />
        </div>

        {/* Google Button */}
        <button
          type="button"
          className="w-full border border-gray-200 py-2 rounded-md hover:bg-gray-50 transition"
        >
          Continue with Google
        </button>

        {/* Signup */}
        <p className="text-sm text-center mt-2">
          Don&apos;t have an account?{" "}
          <Link to="/sign-up" className="text-amber-600 hover:underline">
            Sign Up
          </Link>
        </p>
        <p className="text-gray-600 text-center text-xs">
          &copy; 2026 DriveHub. All rights reserved.
        </p>
      </form>
    </div>
  );
};

export default LoginForm;
