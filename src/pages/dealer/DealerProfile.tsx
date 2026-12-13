import { useSessionUser } from "../../services/authServices";
import UserAvatar from "../../components/ui/UserAvatar";

export default function DealerProfile() {
  const user = useSessionUser();
  if (!user) return null;
  return <section className="max-w-xl space-y-5">
    <h1 className="font-heading text-2xl font-bold">Dealer profile</h1>
    <div className="flex items-center gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <UserAvatar user={user} />
      <div className="wrap-anywhere">
        <h2 className="font-heading text-lg font-semibold">{user.name}</h2>
        <p className="text-sm text-gray-600">{user.email}</p>
        {user.isApproved && <p className="mt-2 text-sm font-medium text-green-700">Approved dealer</p>}
      </div>
    </div>
  </section>;
}
