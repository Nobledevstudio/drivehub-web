export type ButtonVariant = "primary" | "secondary" | "outline" | "neutral";
export type ButtonSize = "compact" | "sm" | "md" | "lg";

export interface ButtonStyleOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Fully rounded, used for account actions in the public navbar. */
  pill?: boolean;
  fullWidth?: boolean;
  className?: string;
}

const base =
  "inline-flex items-center justify-center gap-2 font-medium font-sans transition-colors cursor-pointer " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 " +
  "disabled:cursor-not-allowed disabled:opacity-50";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-brand text-on-brand hover:bg-brand-hover",
  secondary: "bg-black text-white hover:bg-gray-800",
  outline: "border-2 border-brand text-brand-text hover:bg-brand hover:text-on-brand",
  neutral: "border border-gray-300 bg-white text-gray-700 hover:bg-gray-100",
};

const sizes: Record<ButtonSize, string> = {
  // Vehicle card CTA: tighter on small screens.
  compact: "px-3 py-2 text-xs md:px-4 md:py-3 md:text-sm",
  sm: "px-4 py-2 text-sm",
  md: "px-6 py-3 text-base",
  lg: "px-10 py-4 text-lg",
};

/** Shared classes for buttons and button-styled links. */
export const buttonClasses = ({
  variant = "primary",
  size = "md",
  pill = false,
  fullWidth = false,
  className = "",
}: ButtonStyleOptions = {}) =>
  [
    base,
    variants[variant],
    sizes[size],
    pill ? "rounded-full" : "rounded-lg",
    fullWidth ? "w-full" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");
