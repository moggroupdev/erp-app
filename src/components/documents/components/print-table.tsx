import type { ReactNode } from "react";

export default function PrintTable({
  headers,
  rows,
  emptyLabel,
  monoColumnIndexes = [],
  noWrapIndexes,
  footerRow,
  footerRows,
  tableClassName,
  headerClassName = "text-[9px]",
  columnWidths,
  wrapHeaders = false,
}: {
  headers: string[];
  rows: ReactNode[][];
  emptyLabel: string;
  monoColumnIndexes?: number[];
  /** Column indexes that get `text-nowrap`. When omitted, all columns wrap normally. */
  noWrapIndexes?: number[];
  footerRow?: ReactNode[];
  footerRows?: ReactNode[][];
  /** Override the default table font-size class (e.g. `"text-[9px]"`). */
  tableClassName?: string;
  /** Override the default header font-size class. */
  headerClassName?: string;
  /** Optional fixed widths per column (e.g. `"8%"`, `"42%"`). */
  columnWidths?: string[];
  /** Let header labels wrap instead of staying on one line (use with narrow fixed columns). */
  wrapHeaders?: boolean;
}) {
  const resolvedFooterRows = footerRows ?? (footerRow ? [footerRow] : []);

  if (rows.length === 0 && resolvedFooterRows.length === 0) {
    return <p className="py-2 text-[10px] text-gray-500">{emptyLabel}</p>;
  }

  function cellClasses(cellIndex: number) {
    const parts = ["px-2.5 py-2"];
    if (monoColumnIndexes.includes(cellIndex)) parts.push("font-mono text-gray-600");
    if (noWrapIndexes?.includes(cellIndex)) parts.push("text-nowrap");
    return parts.join(" ");
  }

  return (
    <table className={`w-full border-collapse ${columnWidths ? "table-fixed" : ""} ${tableClassName ?? "text-[10px]"}`}>
      {columnWidths ? (
        <colgroup>
          {columnWidths.map((width, index) => (
            <col key={index} style={{ width }} />
          ))}
        </colgroup>
      ) : null}
      <thead className="break-inside-avoid break-after-avoid">
        <tr
          className={`border-b border-gray-300 bg-gray-50 ${headerClassName} font-medium tracking-wide text-gray-500 uppercase`}
        >
          {headers.map((header, headerIndex) => (
            <th
              key={headerIndex}
              className={`px-2.5 py-2 text-start ${wrapHeaders ? "" : "text-nowrap"}`.trim()}
              style={columnWidths?.[headerIndex] ? { width: columnWidths[headerIndex] } : undefined}
            >
              {header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 ? (
          <tr className="break-inside-avoid border-b border-gray-200">
            <td colSpan={headers.length} className="px-2.5 py-2 text-gray-500">
              {emptyLabel}
            </td>
          </tr>
        ) : (
          rows.map((row, rowIndex) => (
            <tr key={rowIndex} className="break-inside-avoid border-b border-gray-200">
              {row.map((cell, cellIndex) => (
                <td key={`${rowIndex}-${cellIndex}`} className={cellClasses(cellIndex)}>
                  {cell}
                </td>
              ))}
            </tr>
          ))
        )}
        {resolvedFooterRows.map((footer, footerIndex) => (
          <tr
            key={`footer-${footerIndex}`}
            className="break-inside-avoid border-b border-gray-200 bg-gray-50 font-semibold text-gray-700"
          >
            {footer.map((cell, cellIndex) => (
              <td key={`footer-${footerIndex}-${cellIndex}`} className="px-2.5 py-2">
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
