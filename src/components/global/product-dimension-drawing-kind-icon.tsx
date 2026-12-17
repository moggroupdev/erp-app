import { Box, Boxes, FileText, Image as ImageIcon, Layers, Ruler, type LucideProps } from "lucide-react";
import {
  PRODUCT_DIMENSION_DRAWING_KINDS,
  type ProductDimensionDrawingKind,
} from "@/lib/constants/enums/derived/product-dimension-drawing-kinds";

/** Icon for a drawing file kind (`null` = unknown extension). */
export default function ProductDimensionDrawingKindIcon({
  kind,
  ...props
}: { kind: ProductDimensionDrawingKind | null } & LucideProps) {
  switch (kind) {
    case PRODUCT_DIMENSION_DRAWING_KINDS.IMAGE:
      return <ImageIcon {...props} />;
    case PRODUCT_DIMENSION_DRAWING_KINDS.DXF:
      return <Ruler {...props} />;
    case PRODUCT_DIMENSION_DRAWING_KINDS.SLDPRT:
      return <Box {...props} />;
    case PRODUCT_DIMENSION_DRAWING_KINDS.SLDASM:
      return <Boxes {...props} />;
    case PRODUCT_DIMENSION_DRAWING_KINDS.SLDDRW:
      return <Layers {...props} />;
    default:
      return <FileText {...props} />;
  }
}
