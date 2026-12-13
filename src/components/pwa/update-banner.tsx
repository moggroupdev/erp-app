"use client";

import { Button } from "@mantine/core";
import { RefreshCw } from "lucide-react";
import { useI18n } from "@/lib/i18n/hooks";
import usePwa from "@/hooks/use-pwa";

export default function UpdateBanner() {
  const { translate } = useI18n();
  const { updateReady, applyUpdate } = usePwa();

  if (!updateReady) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-60 flex justify-center p-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:p-4">
      <div className="border-ochre-200 pointer-events-auto flex w-full max-w-lg items-start gap-3 rounded-xl border bg-white p-3 shadow-sm sm:items-center sm:p-3.5">
        <div className="bg-ochre-50 text-ochre-700 mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg sm:mt-0">
          <RefreshCw size={18} strokeWidth={1.75} />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-gray-900">{translate("New version available", "يتوفر إصدار جديد")}</p>
          <p className="mt-0.5 text-xs text-gray-600 sm:text-sm">
            {translate(
              "Reload when you are ready. Unsaved form changes may be lost.",
              "أعد التحميل عندما تكون جاهزاً. قد تُفقد التغييرات غير المحفوظة في النماذج.",
            )}
          </p>
        </div>

        <Button type="button" color="ochre" size="compact-sm" radius="md" onClick={applyUpdate}>
          {translate("Reload", "إعادة التحميل")}
        </Button>
      </div>
    </div>
  );
}
