import LocalizedSelect, { LocalizedSelectProps } from "@/components/ui/localized-select";
import { PRODUCT_BOM_STATUS_LABELS_LIST } from "@/lib/constants/enums/product-bom-status";

export type SelectProductBomStatusProps = Omit<LocalizedSelectProps, "labelsList">;

/**
 * Static select from `PRODUCT_BOM_STATUS_*` enum labels.
 */
export default function SelectProductBomStatus(props: SelectProductBomStatusProps) {
  return <LocalizedSelect {...props} labelsList={PRODUCT_BOM_STATUS_LABELS_LIST} />;
}
