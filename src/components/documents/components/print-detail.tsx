import type { ReactNode } from "react";

export default function PrintDetail({
  label,
  value,
  mono = false,
  valueClassName = "text-xs",
  labelClassName = "text-[10px]",
}: {
  label: string;
  value: ReactNode;
  mono?: boolean;
  valueClassName?: string;
  labelClassName?: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className={`${labelClassName} text-gray-500`}>{label}</span>
      <span className={`${valueClassName} font-medium ${mono ? "font-mono" : ""}`}>{value}</span>
    </div>
  );
}
