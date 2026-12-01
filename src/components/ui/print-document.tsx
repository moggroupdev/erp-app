"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { Button, Menu } from "@mantine/core";
import { Printer } from "lucide-react";

function escapeCssContent(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r?\n/g, " ");
}

export default function PrintDocument({
  title,
  buttonLabel,
  children,
  paperWidth = 210,
  paperHeight = 297,
  paperMarginX = 10,
  paperMarginTop = 18,
  paperMarginBottom = 20,
  showPageNumbers = true,
  pageFooter,
  icon = <Printer size={15} />,
  buttonType = "menu",
  onBeforePrint,
  renderTrigger,
}: {
  title: string;
  buttonLabel?: string;
  children: React.ReactNode;
  paperWidth?: number;
  paperHeight?: number;
  paperMarginX?: number;
  paperMarginTop?: number;
  paperMarginBottom?: number;
  /** When true, prints the page number centered at the bottom of each page (Chrome 131+, Safari 18.2+). */
  showPageNumbers?: boolean;
  /** Printed in the bottom margin, on the line directly above the page number. */
  pageFooter?: string;
  icon?: React.ReactNode;
  buttonType?: "menu" | "button" | "icon";
  /** Async callback invoked before printing. Print is delayed until it resolves. */
  onBeforePrint?: () => Promise<void> | void;
  /** Render a fully custom trigger while reusing the internal print behavior. */
  renderTrigger?: (params: {
    onClick: () => void;
    loading: boolean;
    disabled: boolean;
    label: string;
    icon: React.ReactNode;
  }) => React.ReactNode;
}) {
  const label = buttonLabel ?? title;
  const printId = `print-doc-${useId().replace(/:/g, "")}`;
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const executePrint = useCallback(() => {
    const previousTitle = document.title;
    document.title = title;

    const style = document.createElement("style");
    style.setAttribute("data-print-document", printId);
    const isRtl = document.documentElement.dir === "rtl";
    // Start of the footer line: right in RTL, left in LTR (same band as page numbers).
    const footerSide = isRtl ? "right" : "left";
    const pageNumberRule = pageFooter
      ? `
          @bottom-${footerSide} {
            content: "${escapeCssContent(pageFooter)}";
            white-space: nowrap;
            text-align: ${footerSide};
            direction: ${isRtl ? "rtl" : "ltr"};
            vertical-align: top;
            font-weight: 400;
            color: #6b7280;
            font-size: 5.5pt;
            line-height: 1.35;
            padding-top: 2.5mm;
          }
          @bottom-center {
            content: ${showPageNumbers ? 'counter(page) " / " counter(pages)' : '""'};
            text-align: center;
            direction: ltr;
            vertical-align: top;
            font-size: 9pt;
            line-height: 1.35;
            padding-top: 2.5mm;
          }`
      : showPageNumbers
        ? `
          @bottom-center {
            content: counter(page) " / " counter(pages);
            direction: ltr;
            font-size: 9pt;
          }`
        : "";

    style.textContent = `
      @media print {
        @page {
          margin: ${paperMarginTop}mm ${paperMarginX}mm ${paperMarginBottom}mm;
          size: ${paperWidth}mm ${paperHeight}mm;${pageNumberRule}
        }
        html, body {
          height: auto !important;
          min-height: 0 !important;
          overflow: visible !important;
          margin: 0 !important;
          padding: 0 !important;
        }
        body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        body > *:not(#${printId}) { display: none !important; }
        #${printId} {
          display: block !important;
          width: 100%;
        }
        #${printId} .print-footer-rule {
          position: fixed;
          right: 0;
          bottom: 0;
          left: 0;
          border-top: 0.5pt solid #d1d5db;
          height: 0;
        }
      }
    `;
    document.head.appendChild(style);

    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      document.title = previousTitle;
      style.remove();
      window.removeEventListener("afterprint", cleanup);
    };

    window.addEventListener("afterprint", cleanup);
    window.print();
    // Some browsers may not fire afterprint reliably
    setTimeout(cleanup, 1000);
  }, [title, printId, paperWidth, paperHeight, paperMarginX, paperMarginTop, paperMarginBottom, showPageNumbers, pageFooter]);

  const handlePrint = useCallback(async () => {
    if (onBeforePrint) {
      setLoading(true);
      try {
        await onBeforePrint();
      } finally {
        setLoading(false);
      }
      // Allow a tick for React to re-render children with new data
      await new Promise((r) => setTimeout(r, 0));
    }
    executePrint();
  }, [onBeforePrint, executePrint]);

  const loadingIcon = loading ? <Printer size={15} className="animate-pulse" /> : icon;

  const trigger = renderTrigger ? (
    renderTrigger({
      onClick: () => {
        void handlePrint();
      },
      loading,
      disabled: loading,
      label,
      icon: loadingIcon,
    })
  ) : buttonType === "menu" ? (
    <Menu.Item onClick={handlePrint} leftSection={loadingIcon} disabled={loading}>
      {label}
    </Menu.Item>
  ) : buttonType === "button" ? (
    <Button onClick={handlePrint} leftSection={loadingIcon} color="dark" variant="light" radius="md" disabled={loading}>
      {label}
    </Button>
  ) : (
    <button
      type="button"
      onClick={handlePrint}
      disabled={loading}
      title={label}
      aria-label={label}
      className="text-gray-600 hover:text-gray-800 disabled:cursor-not-allowed disabled:text-gray-300"
    >
      {loading ? <Printer size={14} className="animate-pulse" /> : <Printer size={14} />}
    </button>
  );

  return (
    <>
      {trigger}
      {mounted &&
        createPortal(
          <div id={printId} className="hidden">
            {pageFooter ? <div className="print-footer-rule" /> : null}
            {children}
          </div>,
          document.body,
        )}
    </>
  );
}
