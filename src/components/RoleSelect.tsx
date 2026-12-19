type Role = "customer" | "dealer";

type RoleSelectProps = {
  role: Role | "";
  setRole: (role: Role) => void;
};

const choices: { value: Role; title: string; hint: string }[] = [
  { value: "customer", title: "Customer", hint: "I want to explore cars" },
  { value: "dealer", title: "Dealer", hint: "I want to list my cars" },
];

/** Account type radio cards for sign-up. Render inside the form so `required` is enforced on submit. */
const RoleSelect = ({ role, setRole }: RoleSelectProps) => (
  <fieldset className="mt-3 space-y-3">
    <legend className="text-sm font-medium">Choose your account type</legend>
    {/* Stacked on narrow phones, side by side from sm (640px). */}
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {choices.map(({ value, title, hint }) => (
        <label
          key={value}
          className={`flex cursor-pointer items-center justify-between gap-3 rounded-md border p-4 transition has-focus-visible:ring-2 has-focus-visible:ring-amber-400
          ${role === value ? "border-amber-500 bg-amber-50" : "border-gray-200 hover:border-gray-300"}`}
        >
          <span>
            <span className="block font-medium">{title}</span>
            <span className="block text-xs text-gray-500">{hint}</span>
          </span>
          <input
            type="radio"
            name="role"
            value={value}
            required
            checked={role === value}
            onChange={() => setRole(value)}
            className="size-4 shrink-0 accent-amber-500"
          />
        </label>
      ))}
    </div>
  </fieldset>
);

export default RoleSelect;
