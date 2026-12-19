import type { User } from "../../pages/admin/Users";

export function filterUsers(users: User[], search: string, role: string, status: string, joined: Date | null) {
  const query = search.trim().toLowerCase();
  return users.filter(user =>
    (!role || role === user.role) &&
    (!status || status === user.status) &&
    (!joined || new Date(user.joinedDate).toDateString() === joined.toDateString()) &&
    (!query || [user.name, user.email, user.phone, user.businessName, user.location, user._id].some(value => value?.toLowerCase().includes(query)))
  );
}

export function usersCsv(users: User[]) {
  const rows = [
    ["ID", "Name", "Email", "Phone", "Role", "Status", "Joined"],
    ...users.map(u => [u._id, u.name, u.email, u.phone, u.role, u.status, new Date(u.joinedDate).toLocaleDateString()]),
  ];
  return rows.map(row => row.map(value => {
    const text = value ?? "";
    const safe = /^\s*[=+@-]/.test(text) ? "'" + text : text;
    return '"' + safe.replaceAll('"', '""') + '"';
  }).join(",")).join("\r\n");
}

export function exportUsers(users: User[]) {
  const url = URL.createObjectURL(new Blob(["\uFEFF", usersCsv(users)], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "drivehub-users.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
