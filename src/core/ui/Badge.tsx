import React from "react";
import { cn } from "../lib/utils";

type Variant =
  | "primary"
  | "success"
  | "warning"
  | "info"
  | "danger"
  | "neutral";

const styles: Record<Variant, string> = {
  primary: "bg-[#EEF2FF] text-[#2A3FD6] border border-[#5170FF]/20",
  info: "bg-[#5170FF] text-white border border-[#5170FF]",
  success: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  warning: "bg-amber-50 text-amber-800 border border-amber-200",
  danger: "bg-rose-50 text-rose-700 border border-rose-200",
  neutral: "bg-slate-100 text-slate-700 border border-slate-200",
};

export const Badge: React.FC<{
  children: React.ReactNode;
  variant?: Variant;
  className?: string;
}> = ({ children, variant = "neutral", className }) => (
  <span
    className={cn(
      "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap",
      styles[variant],
      className,
    )}
  >
    {children}
  </span>
);
