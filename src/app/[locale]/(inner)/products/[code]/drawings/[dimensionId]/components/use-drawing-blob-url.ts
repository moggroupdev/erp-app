"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import usePrivateRequest from "@/hooks/use-private-request";
import productsApi from "@/lib/api/products";
import { queryKeys } from "@/lib/api/query-keys";
import { staleTimes } from "@/lib/constants/stale-times";

/**
 * Loads a drawing file through the authenticated endpoint and exposes it as an object URL
 * (a plain `src` cannot send the bearer header). The URL is revoked on unmount.
 */
export default function useDrawingBlobUrl({
  productCode,
  dimensionId,
  drawingId,
  enabled,
}: {
  productCode: string;
  dimensionId: string;
  drawingId: string;
  enabled: boolean;
}) {
  const privateRequest = usePrivateRequest();

  const blobQuery = useQuery({
    queryKey: queryKeys.products.dimensionDrawingFile(productCode, dimensionId, drawingId),
    queryFn: ({ signal }) =>
      productsApi.getDimensionDrawingFileBlob({ privateRequest, code: productCode, dimensionId, drawingId, signal }),
    staleTime: staleTimes.products,
    enabled,
  });

  const blob = blobQuery.data;
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!blob) return;
    // The object URL is an external resource tied to this effect's lifetime (revoked in cleanup).
    const objectUrl = URL.createObjectURL(blob);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUrl(objectUrl);
    return () => {
      URL.revokeObjectURL(objectUrl);
      setUrl(null);
    };
  }, [blob]);

  return { url, loading: blobQuery.isFetching || (!!blob && !url), error: blobQuery.error };
}
