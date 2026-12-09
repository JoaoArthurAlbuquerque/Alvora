import React from "react";
import { cn } from "../lib/utils";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hoverable?: boolean;
  padded?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  className,
  hoverable = false,
  padded = true,
  ...props
}) => (
  <div
    className={cn(
      "bg-white rounded-[12px] border border-[#E2E8F0] transition-colors duration-200",
      padded && "p-4 sm:p-5",
      hoverable &&
        "group hover:border-[#5170FF]/40 hover:bg-[#F5F7FF]/40",
      className,
    )}
    {...props}
  >
    {children}
  </div>
);
