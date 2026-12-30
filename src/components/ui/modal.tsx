"use client";

import { useLocale } from "@/lib/i18n/hooks";
import { translate } from "@/lib/i18n/utils";
import { Modal as M } from "@mantine/core";

export default function Modal({
  opened,
  onClose,
  title = "",
  centerTitle = false,
  size = "md",
  fullScreen = false,
  fitViewport = false,
  headerAction,
  closeOnEscape = true,
  children,
}: {
  opened: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  centerTitle?: boolean;
  /** Mantine size token, pixel width, or CSS width (e.g. `"90%"`). */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | number | (string & {});
  /** Fills the viewport and lays the content out as a column that children can grow into. */
  fullScreen?: boolean;
  /** Caps the modal to the viewport so children can own scrolling. */
  fitViewport?: boolean;
  /** Control shown beside the title. */
  headerAction?: React.ReactNode;
  /** Set to false while a nested modal is open, so Escape closes only that one. */
  closeOnEscape?: boolean;
  children: React.ReactNode;
}) {
  const locale = useLocale();
  const fillColumn = fullScreen || fitViewport;

  const heading =
    title &&
    (typeof title === "string" ? (
      <h3
        className={`${headerAction ? "" : "mb-2.5"}text-base leading-relaxed font-semibold sm:text-lg sm:leading-snug ${centerTitle ? "text-center" : ""}`}
      >
        {title}
      </h3>
    ) : (
      <div className={headerAction ? "" : "mb-2.5"}>{title}</div>
    ));

  return (
    <M
      opened={opened}
      onClose={onClose}
      withCloseButton={false}
      closeOnEscape={closeOnEscape}
      centered
      radius={20}
      dir={translate(locale, "ltr", "rtl")}
      size={size}
      fullScreen={fullScreen}
      styles={{
        // The inner is width 100% with no left/right. Scroll lock adds a physical
        // right margin, so in Arabic the inner sits 17px off the left edge.
        inner: { left: 0, right: 0, width: "auto" },
        ...(fullScreen ? { body: { height: "100%" } } : {}),
        ...(fitViewport
          ? {
              content: { overflow: "hidden", display: "flex", flexDirection: "column" },
              body: {
                flex: 1,
                minHeight: 0,
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
              },
            }
          : {}),
      }}
    >
      <div className={fillColumn ? "flex min-h-0 flex-1 flex-col p-2.5" : "p-2.5"}>
        {headerAction ? (
          <div className="mb-2.5 flex shrink-0 items-center justify-between gap-2">
            {heading}
            {headerAction}
          </div>
        ) : fillColumn ? (
          <div className="shrink-0">{heading}</div>
        ) : (
          heading
        )}
        {fitViewport ? <div className="flex min-h-0 flex-1 flex-col">{children}</div> : children}
      </div>
    </M>
  );
}
