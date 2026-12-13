import type { ButtonHTMLAttributes } from "react";
import { buttonClasses, type ButtonStyleOptions } from "./buttonStyles";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & ButtonStyleOptions;

/** Shared button. For links styled as buttons, use buttonClasses from ./buttonStyles. */
const Button = ({
  variant,
  size,
  pill,
  fullWidth,
  className,
  type = "button",
  ...rest
}: ButtonProps) => (
  <button
    type={type}
    className={buttonClasses({ variant, size, pill, fullWidth, className })}
    {...rest}
  />
);

export default Button;
