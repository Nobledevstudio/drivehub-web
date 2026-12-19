import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import axios from "axios";
import AuthLayout from "../../components/auth/AuthLayout";
import AuthLeft from "../../components/auth/AuthLeft";
import Button from "../../components/ui/Button";
import { api } from "../../services/api";
import { clearSession, getToken } from "../../services/authServices";

const field = "mt-2 w-full rounded-lg border border-gray-300 px-3 py-3 focus:outline-none focus:ring-2 focus:ring-brand";

export default function ForgotPassword() {
  const location = useLocation();
  const reset = location.pathname === "/reset-password";
  const [token] = useState(()=>location.hash.slice(1));
  const [message,setMessage] = useState("");
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  useEffect(()=>{
    if (reset && location.hash) window.history.replaceState(window.history.state,"",location.pathname);
  },[reset,location.hash,location.pathname]);

  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const password = data.get("password");
    if (reset && password!==data.get("confirm")) return setError("Passwords do not match.");
    setBusy(true);
    setError("");
    try {
      const result = await api.post(reset?"/auth/reset-password":"/auth/forgot-password",
        reset?{password,token}:{email:data.get("email")},{timeout:15000});
      const current = getToken();
      if (reset && current) clearSession(current);
      setMessage(reset?"Your password has changed. Sign in again on each device.":result.data.message);
    } catch(err) {
      setError((axios.isAxiosError(err) && err.response?.data?.message) || "Could not complete the request. Try again.");
    } finally {setBusy(false);}
  }
  const valid = !reset || /^[a-f0-9]{64}$/.test(token);
  return <AuthLayout left={<AuthLeft title="Get back to" description="Recover access to your DriveHub account."/>}
    right={<section className="w-full max-w-md space-y-6 text-sm">
      <h1 className="font-heading text-3xl font-bold">{reset?"Choose a new password":"Forgot your password?"}</h1>
      {message ? <p role="status" className="rounded-xl bg-amber-50 p-4">{message}</p> :
        !valid ? <p role="alert">This link is incomplete. Request another one.</p> :
        <form onSubmit={submit} className="grid gap-5">
          {reset ? <>
            <label>New password<input className={field} autoComplete="new-password" type="password" minLength={6} required name="password"/></label>
            <label>Confirm password<input className={field} autoComplete="new-password" type="password" required name="confirm"/></label>
          </> : <>
            <p className="text-gray-600">Enter your account email to request a single-use link. It expires in 15 minutes.</p>
            <label>Email address<input className={field} required type="email" name="email" autoComplete="email"/></label>
          </>}
          {error && <p role="alert" className="text-red-700">{error}</p>}
          <Button disabled={busy} type="submit">{busy?"Please wait…":reset?"Update password":"Send reset link"}</Button>
        </form>}
      <div className="flex flex-wrap justify-between gap-3 font-semibold underline">
        <Link to="/login">Back to sign in</Link>
        {reset && !message ? <Link to="/forgot-password">Request a new link</Link> : <Link to="/contact-us">Contact support</Link>}
      </div>
    </section>}/>;
}
