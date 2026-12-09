import type { ReactNode } from "react";

export default function PrintSectionHeading({
  title,
  subtitle,
  titleClassName = "text-base font-semibold",
}: {
  title: ReactNode;
  subtitle?: string;
  titleClassName?: string;
}) {
  return (
    <div className="flex break-after-avoid flex-col gap-0.5">
      <h2 className={titleClassName}>{title}</h2>
      {subtitle && <p className="text-[10px] leading-snug text-gray-500">{subtitle}</p>}
    </div>
  );
}
