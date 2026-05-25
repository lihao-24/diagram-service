import type { ButtonHTMLAttributes, ReactNode } from "react";

type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-label"> & {
  ariaLabel: string;
  children: ReactNode;
};

export function IconButton({ ariaLabel, className = "", children, type = "button", ...props }: IconButtonProps) {
  return (
    <button className={`ui-icon-button ${className}`.trim()} aria-label={ariaLabel} type={type} {...props}>
      {children}
    </button>
  );
}
