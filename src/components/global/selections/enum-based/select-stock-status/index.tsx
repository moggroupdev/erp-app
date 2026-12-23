import LocalizedSelect, { LocalizedSelectProps } from "@/components/ui/localized-select";
import { STOCK_STATUS_LABELS_LIST } from "@/lib/constants/enums/derived/stock-statuses";

export type SelectStockStatusProps = Omit<LocalizedSelectProps, "labelsList">;

/**
 * Static select from `STOCK_STATUS_*` enum labels.
 */
export default function SelectStockStatus(props: SelectStockStatusProps) {
  return <LocalizedSelect {...props} labelsList={STOCK_STATUS_LABELS_LIST} />;
}
