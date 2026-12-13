import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, LayoutDashboard } from "lucide-react";
import type { SessionUser } from "../../services/authServices";
import UserAvatar from "../ui/UserAvatar";
import LogoutButton from "../auth/LogoutButton";

export default function AccountMenu({ user }: { user: SessionUser }) {
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);

  return (
    <div ref={container} className="relative"
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
      onKeyDown={event => {
        if (event.key === "Escape") {
          setOpen(false);
          trigger.current?.focus();
        }
      }}>
      <button ref={trigger} type="button" aria-label={`Account for ${user.name}`}
        aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)}
        className="flex cursor-pointer items-center gap-1 rounded-full p-0.5 hover:bg-gray-50 focus-visible:ring-2 focus-visible:ring-amber-500">
        <UserAvatar user={user} />
        <ChevronDown size={16} className={`text-gray-600 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div id={id} className="absolute right-0 top-full z-50 mt-2 w-60 rounded-xl border border-gray-200 bg-white p-2 text-sm shadow-lg">
          <div className="mb-1 border-b border-gray-100 px-3 py-2">
            <p className="wrap-anywhere font-semibold text-gray-900">{user.name}</p>
            <p className="mt-0.5 capitalize text-gray-500">{user.role}</p>
          </div>
          <Link to={`/${user.role}/dashboard`} onClick={() => setOpen(false)}
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-gray-700 hover:bg-gray-100">
            <LayoutDashboard size={20} /> Dashboard
          </Link>
          <LogoutButton sidebar />
        </div>
      )}
    </div>
  );
}
