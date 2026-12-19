import { useEffect, useState } from "react";

/** Current time in ms, refreshed on an interval (default 30s) so countdowns stay current. */
export const useNow = (intervalMs = 30000) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
};
