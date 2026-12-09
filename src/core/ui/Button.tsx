import React from "react";
import { cn } from "../lib/utils";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "outline" | "danger";
  size?: "sm" | "md" | "lg";
  icon?: React.ReactNode;
}

const sizes = {
  sm: "h-8 px-3 text-xs gap-1.5 rounded-[10px]",
  md: "h-10 px-4 text-sm gap-2 rounded-[10px]",
  lg: "h-11 px-5 text-sm gap-2 rounded-[12px]",
};

const variants = {
  primary:
    "bg-[#5170FF] text-white hover:bg-[#3B59FF] border border-[#5170FF]",
  secondary:
    "bg-[#EEF2FF] text-[#2A3FD6] hover:bg-[#5170FF]/15 border border-[#5170FF]/15",
  outline:
    "border border-[#E2E8F0] bg-white text-[#1E293B] hover:border-[#5170FF]/40 hover:text-[#5170FF] hover:bg-[#F5F7FF]",
  ghost: "text-[#1E293B] hover:text-[#5170FF] hover:bg-[#EEF2FF]",
  danger:
    "bg-rose-600 text-white hover:bg-rose-700 border border-rose-700",
};

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = "primary",
  size = "md",
  icon,
  className,
  type = "button",
  ...props
}) => (
  <button
    type={type}
    className={cn(
      "inline-flex items-center justify-center font-semibold cursor-pointer transition-colors duration-150 active:scale-[0.99]",
      "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5170FF]/25",
      "disabled:opacity-50 disabled:pointer-events-none",
      sizes[size],
      variants[variant],
      className,
    )}
    {...props}
  >
    {icon && <span className="inline-flex shrink-0">{icon}</span>}
    {children}
  </button>
);
