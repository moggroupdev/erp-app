"use client";

import { useMemo, useState } from "react";
import { usePathname, useParams, useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useDisclosure } from "@mantine/hooks";
import { Button, Tabs } from "@mantine/core";
import { toast } from "sonner";
import { Download, Upload } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";
import useDocumentTitle from "@/hooks/use-document-title";
import useHasPermission from "@/hooks/use-has-permission";
import usePrivateRequest from "@/hooks/use-private-request";
import productsApi from "@/lib/api/products";
import { queryKeys } from "@/lib/api/query-keys";
import { staleTimes } from "@/lib/constants/stale-times";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { formatDimensionLabelText } from "@/lib/helpers/format-dimension-label";
import {
  getProductDimensionDrawingKind,
  getProductDimensionDrawingKindLabel,
  isValidProductDimensionDrawingKind,
  PRODUCT_DIMENSION_DRAWING_KIND_VALUES,
  PRODUCT_DIMENSION_DRAWING_KINDS,
  type ProductDimensionDrawingKind,
} from "@/lib/constants/enums/derived/product-dimension-drawing-kinds";
import type { ProductDimensionDrawing } from "@/types/product";
import LayoutBox from "@/components/ui/layout-box";
import RefetchButton from "@/components/ui/refetch-button";
import DeleteModal from "@/components/ui/delete-modal";
import LoadingSection from "@/components/ui/sections/loading";
import ErrorSection from "@/components/ui/sections/error";
import EmptySection from "@/components/ui/sections/empty";
import ProductDimensionDrawingUploadModal from "@/components/global/data-modals/product-dimension-drawing-upload-modal";
import DrawingCard from "./components/drawing-card";
import DrawingPreviewModal from "./components/drawing-preview-modal";
import RenameDrawingModal from "./components/rename-drawing-modal";

const PAGE_TITLE = { en: "Working Drawings", ar: "الرسومات التنفيذية" };

export default function Page() {
  const { locale, translate, translation } = useI18n();
  const { code, dimensionId } = useParams<{ code: string; dimensionId: string }>();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const privateRequest = usePrivateRequest();
  const queryClient = useQueryClient();

  const canAdd = useHasPermission(PERMISSIONS.ADD_PRODUCT_DIMENSION_DRAWING);
  const canUpdate = useHasPermission(PERMISSIONS.UPDATE_PRODUCT_DIMENSION_DRAWING);
  const canDelete = useHasPermission(PERMISSIONS.DELETE_PRODUCT_DIMENSION_DRAWING);

  const [uploadOpened, { open: openUpload, close: closeUpload }] = useDisclosure(false);
  const [drawingToPreview, setDrawingToPreview] = useState<ProductDimensionDrawing | null>(null);
  const [drawingToRename, setDrawingToRename] = useState<ProductDimensionDrawing | null>(null);
  const [drawingToDelete, setDrawingToDelete] = useState<ProductDimensionDrawing | null>(null);

  const tabParam = searchParams.get("tab");
  const activeTab: ProductDimensionDrawingKind = isValidProductDimensionDrawingKind(tabParam)
    ? tabParam
    : PRODUCT_DIMENSION_DRAWING_KINDS.ALL;

  function setTab(kind: ProductDimensionDrawingKind) {
    const params = new URLSearchParams(searchParams.toString());
    if (kind === PRODUCT_DIMENSION_DRAWING_KINDS.ALL) params.delete("tab");
    else params.set("tab", kind);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  const productQuery = useQuery({
    queryKey: queryKeys.products.detail(code),
    queryFn: ({ signal }) => productsApi.get({ privateRequest, code, signal }),
    staleTime: staleTimes.products,
  });

  const dimensionsQuery = useQuery({
    queryKey: queryKeys.products.dimensions(code),
    queryFn: ({ signal }) => productsApi.listDimensions({ privateRequest, code, signal }),
    staleTime: staleTimes.products,
  });

  const drawingsKey = queryKeys.products.dimensionDrawings(code, dimensionId);
  const drawingsQuery = useQuery({
    queryKey: drawingsKey,
    queryFn: ({ signal }) => productsApi.listDimensionDrawings({ privateRequest, code, dimensionId, signal }),
    staleTime: staleTimes.products,
  });

  const product = productQuery.data || null;
  const dimension = dimensionsQuery.data?.find((item) => item.id === dimensionId) || null;
  const drawings = useMemo(() => drawingsQuery.data ?? [], [drawingsQuery.data]);

  const loading = productQuery.isFetching || dimensionsQuery.isFetching || drawingsQuery.isFetching;
  const queryError = productQuery.error || dimensionsQuery.error || drawingsQuery.error;
  const errorMessage = queryError ? getErrorMessage(locale, queryError) : "";

  const dimensionLabel = dimension ? formatDimensionLabelText(dimension, translation.productDimensionUnit) : "";

  useDocumentTitle(
    `${translate(PAGE_TITLE.en, PAGE_TITLE.ar)}${product ? ` | ${product.title}` : ""} | ${translate("Products", "المنتجات")}`,
  );

  function handleRetry() {
    productQuery.refetch();
    dimensionsQuery.refetch();
    drawingsQuery.refetch();
  }

  // Drawings grouped by kind; counts feed the tab badges.
  const drawingsByKind = useMemo(() => {
    const groups = new Map<ProductDimensionDrawingKind, ProductDimensionDrawing[]>();
    for (const kind of PRODUCT_DIMENSION_DRAWING_KIND_VALUES) groups.set(kind, []);
    for (const drawing of drawings) {
      groups.get(PRODUCT_DIMENSION_DRAWING_KINDS.ALL)!.push(drawing);
      const kind = getProductDimensionDrawingKind(drawing.originalFilename);
      if (kind) groups.get(kind)!.push(drawing);
    }
    return groups;
  }, [drawings]);

  const deleteMutation = useMutation({
    mutationFn: (drawingId: string) => productsApi.deleteDimensionDrawing({ privateRequest, code, dimensionId, drawingId }),
    onSuccess: async (_, drawingId) => {
      queryClient.removeQueries({ queryKey: queryKeys.products.dimensionDrawingFile(code, dimensionId, drawingId) });
      await queryClient.invalidateQueries({ queryKey: drawingsKey });
      setDrawingToDelete(null);
    },
  });

  const downloadMutation = useMutation({
    mutationFn: (drawing: ProductDimensionDrawing) =>
      productsApi.downloadDimensionDrawingFile({
        privateRequest,
        code,
        dimensionId,
        drawingId: drawing.id,
        originalFilename: drawing.originalFilename,
      }),
    onError: (error) => toast.error(getErrorMessage(locale, error)),
  });

  /** e.g. "Door - 80 × 200 × 4 cm - Drawings - PDFs.zip" (product, dimension, then the tab when filtered). */
  function buildArchiveFilename(kind: ProductDimensionDrawingKind) {
    const parts = [
      product?.title || code,
      dimensionLabel,
      translate("Drawings", "الرسومات"),
      kind === PRODUCT_DIMENSION_DRAWING_KINDS.ALL ? "" : getProductDimensionDrawingKindLabel(kind, locale),
    ].filter(Boolean);
    const name = parts.join(" - ").replace(/[<>:"/\\|?*\u0000-\u001f]+/g, "-").replace(/\s+/g, " ").trim();
    return `${name}.zip`;
  }

  const archiveMutation = useMutation({
    mutationFn: (kind: ProductDimensionDrawingKind) =>
      productsApi.downloadDimensionDrawingsArchive({
        privateRequest,
        code,
        dimensionId,
        kind,
        filename: buildArchiveFilename(kind),
      }),
    onError: (error) => toast.error(getErrorMessage(locale, error)),
  });

  function handleCloseDelete() {
    setDrawingToDelete(null);
    deleteMutation.reset();
  }

  const downloadingDrawingId = downloadMutation.isPending ? downloadMutation.variables?.id : undefined;

  return (
    <LayoutBox
      header={{
        title: translate(PAGE_TITLE.en, PAGE_TITLE.ar),
        subTitle: product ? `${product.title}${dimensionLabel ? ` (${dimensionLabel})` : ""}` : undefined,
        backLink: true,
        sideElements: (
          <div className="flex items-center gap-3">
            <RefetchButton isFetching={loading} onRefetch={handleRetry} variant="light" />
            {canAdd && (
              <Button color="haze" radius="md" leftSection={<Upload size={14} />} onClick={openUpload}>
                {translate("Upload drawings", "رفع الرسومات")}
              </Button>
            )}
          </div>
        ),
      }}
    >
      {/* Modals stay mounted while the list refetches so upload results and errors are not lost. */}
      <ProductDimensionDrawingUploadModal
        opened={uploadOpened}
        close={closeUpload}
        productCode={code}
        dimensionId={dimensionId}
      />
      <DrawingPreviewModal
        drawing={drawingToPreview}
        onClose={() => setDrawingToPreview(null)}
        productCode={code}
        dimensionId={dimensionId}
        downloading={downloadingDrawingId === drawingToPreview?.id}
        onDownload={(drawing) => downloadMutation.mutate(drawing)}
      />
      <RenameDrawingModal
        drawing={drawingToRename}
        onClose={() => setDrawingToRename(null)}
        productCode={code}
        dimensionId={dimensionId}
      />
      <DeleteModal
        opened={!!drawingToDelete}
        onClose={handleCloseDelete}
        title={translate("Delete drawing", "حذف الرسم")}
        subTitle={translate(
          `Delete "${drawingToDelete?.title ?? ""}"? The file will be removed and this cannot be undone.`,
          `حذف "${drawingToDelete?.title ?? ""}"؟ سيتم حذف الملف ولا يمكن التراجع عن ذلك.`,
        )}
        action={() => {
          if (drawingToDelete) deleteMutation.mutate(drawingToDelete.id);
        }}
        loading={deleteMutation.isPending}
        error={deleteMutation.error ? getErrorMessage(locale, deleteMutation.error) : ""}
      />

      {loading ? (
        <LoadingSection message={translate("Loading drawings", "جاري تحميل الرسومات")} />
      ) : errorMessage ? (
        <ErrorSection
          errorTitle={translate("An error occurred while loading drawings", "حدث خطأ أثناء تحميل الرسومات")}
          errorMessage={errorMessage}
          button={{ text: translate("Retry", "إعادة المحاولة"), onClick: handleRetry }}
        />
      ) : !dimension ? (
        <EmptySection message={translate("This dimension was not found.", "لم يتم العثور على هذا المقاس.")} />
      ) : (
        <>
          <Tabs
            value={activeTab}
            onChange={(value) => value && setTab(value as ProductDimensionDrawingKind)}
            color="haze"
            keepMounted={false}
            className="max-w-full min-w-0"
            styles={{
              list: { flexWrap: "nowrap", overflowX: "auto", overscrollBehaviorX: "contain" },
              tab: { flexShrink: 0 },
            }}
          >
            <Tabs.List>
              {PRODUCT_DIMENSION_DRAWING_KIND_VALUES.map((kind) => (
                <Tabs.Tab
                  key={kind}
                  value={kind}
                  rightSection={<span className="text-xs tabular-nums">{drawingsByKind.get(kind)?.length ?? 0}</span>}
                >
                  {getProductDimensionDrawingKindLabel(kind, locale)}
                </Tabs.Tab>
              ))}
            </Tabs.List>

            {PRODUCT_DIMENSION_DRAWING_KIND_VALUES.map((kind) => {
              const items = drawingsByKind.get(kind) ?? [];
              const archiving = archiveMutation.isPending && archiveMutation.variables === kind;

              return (
                <Tabs.Panel key={kind} value={kind} pt="md">
                  {items.length === 0 ? (
                    <EmptySection message={translate("No drawings in this tab", "لا توجد رسومات في هذا التبويب")} />
                  ) : (
                    <section className="flex flex-col gap-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                          {items.length} {translate("files", "ملفات")}
                        </span>
                        <Button
                          variant="light"
                          color="haze"
                          radius="md"
                          size="xs"
                          leftSection={<Download size={14} />}
                          loading={archiving}
                          disabled={archiveMutation.isPending && !archiving}
                          onClick={() => archiveMutation.mutate(kind)}
                        >
                          {translate(`Download all (${items.length})`, `تنزيل الكل (${items.length})`)}
                        </Button>
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {items.map((drawing) => (
                          <DrawingCard
                            key={drawing.id}
                            drawing={drawing}
                            productCode={code}
                            dimensionId={dimensionId}
                            canUpdate={canUpdate}
                            canDelete={canDelete}
                            downloading={downloadingDrawingId === drawing.id}
                            onPreview={setDrawingToPreview}
                            onDownload={(item) => downloadMutation.mutate(item)}
                            onRename={setDrawingToRename}
                            onDelete={(item) => {
                              deleteMutation.reset();
                              setDrawingToDelete(item);
                            }}
                          />
                        ))}
                      </div>
                    </section>
                  )}
                </Tabs.Panel>
              );
            })}
          </Tabs>
        </>
      )}
    </LayoutBox>
  );
}
