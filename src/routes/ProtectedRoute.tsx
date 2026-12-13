import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { api } from "../services/api";
import { updateUser, useSessionToken, type SessionUser } from "../services/authServices";
import PageLoader from "../components/common/PageLoader";
import Button from "../components/ui/Button";
import LogoutButton from "../components/auth/LogoutButton";

type Props = {
  children: React.ReactNode;
  allowedRoles?: string[];
};

function VerifiedRoute({ token, allowedRoles, children }: Props & { token: string }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    api.get<{ user: SessionUser }>("/auth/me", {
      signal: controller.signal,
      headers: { Authorization: `Bearer ${token}` },
      timeout: 12000,
    }).then(({ data }) => {
      if (controller.signal.aborted) return;
      if (!data.user?.id) throw new Error("Invalid user");
      updateUser(token, data.user);
      setUser(data.user);
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, [token, attempt]);

  if (failed) return (
    <main className="min-h-screen grid place-content-center gap-4 px-4 text-center">
      <p role="alert">We couldn't verify your session. Check your connection and try again.</p>
      <Button onClick={() => { setFailed(false); setAttempt(n => n + 1); }}>Try again</Button>
      <LogoutButton />
    </main>
  );
  if (!user) return <PageLoader title="Checking your session" description="Please wait" />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={`/${user.role}/dashboard`} replace />;
  }
  return <>{children}</>;
}

export default function ProtectedRoute(props: Props) {
  const token = useSessionToken();
  const location = useLocation();
  return token ? <VerifiedRoute key={token} token={token} {...props} /> : <Navigate to="/login" replace state={{ returnTo: location.pathname + location.search }} />;
}
