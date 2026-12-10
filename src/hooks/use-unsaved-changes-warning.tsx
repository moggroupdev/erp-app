"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@mantine/core";
import Modal from "@/components/ui/modal";
import { useI18n } from "@/lib/i18n/hooks";

function isModifiedClick(event: MouseEvent, anchor: HTMLAnchorElement) {
  const anchorTarget = anchor.getAttribute("target");
  return (
    (!!anchorTarget && anchorTarget !== "_self") ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    event.button !== 0
  );
}

function isSamePageAnchor(anchor: HTMLAnchorElement) {
  if (anchor.origin !== window.location.origin) return false;
  return anchor.pathname === window.location.pathname && anchor.search === window.location.search;
}

export type ConfirmNavigation = (onLeave: () => void) => void;

export default function useUnsavedChangesWarning(isDirty: boolean): [ConfirmNavigation, ReactNode] {
  const { translate } = useI18n();
  const router = useRouter();
  const isDirtyRef = useRef(isDirty);
  const pendingLeaveRef = useRef<(() => void) | null>(null);
  const allowUnloadRef = useRef(false);
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    isDirtyRef.current = isDirty;
  }, [isDirty]);

  const close = useCallback(() => {
    pendingLeaveRef.current = null;
    setOpened(false);
  }, []);

  const confirmNavigation = useCallback<ConfirmNavigation>((onLeave) => {
    if (!isDirtyRef.current) {
      onLeave();
      return;
    }
    pendingLeaveRef.current = onLeave;
    setOpened(true);
  }, []);

  const leave = useCallback(() => {
    const onLeave = pendingLeaveRef.current;
    pendingLeaveRef.current = null;
    allowUnloadRef.current = true;
    setOpened(false);
    onLeave?.();
  }, []);

  useEffect(() => {
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      if (!isDirtyRef.current || allowUnloadRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    }

    function handleClick(event: MouseEvent) {
      if (!isDirtyRef.current) return;

      const target = event.target;
      if (!(target instanceof Element)) return;

      const anchor = target.closest("a");
      if (!anchor || !anchor.href) return;
      if (anchor.hasAttribute("download")) return;
      if (isModifiedClick(event, anchor)) return;
      if (isSamePageAnchor(anchor)) return;

      event.preventDefault();
      event.stopPropagation();

      const href = anchor.href;
      const sameOrigin = anchor.origin === window.location.origin;
      const path = `${anchor.pathname}${anchor.search}${anchor.hash}`;
      confirmNavigation(() => {
        if (sameOrigin) router.push(path);
        else window.location.assign(href);
      });
    }

    window.addEventListener("beforeunload", handleBeforeUnload);
    document.addEventListener("click", handleClick, true);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      document.removeEventListener("click", handleClick, true);
    };
  }, [confirmNavigation, router]);

  const unsavedChangesModal = (
    <Modal opened={opened} onClose={close} title={translate("Unsaved changes", "تغييرات غير محفوظة")} size="sm">
      <div className="flex flex-col gap-3">
        <p>
          {translate(
            "You have unsaved changes. Leave this page and discard them?",
            "لديك تغييرات غير محفوظة. هل تريد مغادرة هذه الصفحة وتجاهلها؟",
          )}
        </p>
        <div className="flex gap-2">
          <Button variant="light" color="dark" radius="md" onClick={close} fullWidth>
            {translate("Stay", "البقاء")}
          </Button>
          <Button color="clay" radius="md" onClick={leave} fullWidth>
            {translate("Leave", "مغادرة")}
          </Button>
        </div>
      </div>
    </Modal>
  );

  return [confirmNavigation, unsavedChangesModal];
}
