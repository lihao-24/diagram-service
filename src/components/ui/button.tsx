import type { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  children: ReactNode;
};

const variantClass: Record<ButtonVariant, string> = {
  primary: "ui-button--primary",
  secondary: "ui-button--secondary",
  ghost: "ui-button--ghost",
  danger: "ui-button--danger",
};

export function Button({ variant = "secondary", className = "", children, type = "button", ...props }: ButtonProps) {
  return (
    <button className={`ui-button ${variantClass[variant]} ${className}`.trim()} type={type} {...props}>
      {children}
    </button>
  );
}
