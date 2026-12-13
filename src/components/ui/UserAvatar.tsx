import { useState } from "react";
import type { SessionUser } from "../../services/authServices";

export default function UserAvatar({ user }: { user: SessionUser }) {
  const [failed, setFailed] = useState("");
  const photo = (user.profileImage ?? user.avatar)?.trim();
  const parts = user.name?.trim().split(/\s+/) ?? [];
  const initials = [parts[0], parts.length > 1 ? parts.at(-1) : ""]
    .map(part => part?.charAt(0)).join("").toUpperCase();

  return (
    <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-brand text-sm font-semibold text-on-brand">
      {photo && failed !== photo ? (
        <img src={photo} alt="" referrerPolicy="no-referrer" className="size-full object-cover" onError={() => setFailed(photo)} />
      ) : initials || user.email?.charAt(0).toUpperCase() || "?"}
    </span>
  );
}
