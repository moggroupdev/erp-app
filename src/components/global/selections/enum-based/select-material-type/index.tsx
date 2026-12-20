import LocalizedSelect, { LocalizedSelectProps } from "@/components/ui/localized-select";
import { MATERIAL_TYPE_LABELS_LIST, type MaterialType } from "@/lib/constants/enums/material-types";

export type SelectMaterialTypeProps = Omit<LocalizedSelectProps, "labelsList"> & {
  allowedTypes?: MaterialType[];
};

/**
 * Static select from `MATERIAL_TYPE_*` enum labels.
 */
export default function SelectMaterialType({ allowedTypes, ...props }: SelectMaterialTypeProps) {
  const labelsList = allowedTypes
    ? MATERIAL_TYPE_LABELS_LIST.filter((item) => allowedTypes.includes(item.value))
    : MATERIAL_TYPE_LABELS_LIST;

  return <LocalizedSelect {...props} labelsList={labelsList} />;
}
