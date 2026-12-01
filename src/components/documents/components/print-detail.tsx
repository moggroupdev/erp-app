import type { ReactNode } from "react";

export default function PrintDetail({
  label,
  value,
  mono = false,
  valueClassName = "text-xs",
}: {
  label: string;
  value: ReactNode;
  mono?: boolean;
  valueClassName?: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[10px] text-gray-500">{label}</span>
      <span className={`${valueClassName} font-medium ${mono ? "font-mono" : ""}`}>{value}</span>
    </div>
  );
}
