"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { BeforeInstallPromptEvent } from "@/types/pwa";
import { PWA_SKIP_WAITING_MESSAGE, PWA_SW_URL } from "@/lib/pwa/constants";
import PwaContext from "./context";

function readIsStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const displayStandalone = window.matchMedia("(display-mode: standalone)").matches;
  const iosStandalone = "standalone" in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
  return displayStandalone || iosStandalone;
}

function readIsIosSafari(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  const isIos =
    /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isSafari = /WebKit/.test(ua) && !/CriOS|FxiOS|OPiOS|EdgiOS/.test(ua);
  return isIos && isSafari;
}

export default function PwaContextProvider({
  children,
  onOpenIosInstallHelp,
}: {
  children: React.ReactNode;
  onOpenIosInstallHelp?: () => void;
}) {
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIosSafari, setIsIosSafari] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [updateReady, setUpdateReady] = useState(false);

  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const waitingWorkerRef = useRef<ServiceWorker | null>(null);
  const refreshingRef = useRef(false);

  useEffect(() => {
    setIsStandalone(readIsStandalone());
    setIsIosSafari(readIsIosSafari());

    const media = window.matchMedia("(display-mode: standalone)");
    const syncStandalone = () => setIsStandalone(readIsStandalone());
    media.addEventListener("change", syncStandalone);
    return () => media.removeEventListener("change", syncStandalone);
  }, []);

  useEffect(() => {
    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    let cancelled = false;

    const trackWaiting = (worker: ServiceWorker | null) => {
      if (!worker || worker.state !== "installed") return;
      if (!navigator.serviceWorker.controller) return;
      waitingWorkerRef.current = worker;
      setUpdateReady(true);
    };

    const onControllerChange = () => {
      if (refreshingRef.current) return;
      refreshingRef.current = true;
      window.location.reload();
    };

    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);

    void navigator.serviceWorker
      .register(PWA_SW_URL)
      .then((registration) => {
        if (cancelled) return;
        registrationRef.current = registration;

        trackWaiting(registration.waiting);

        registration.addEventListener("updatefound", () => {
          const installing = registration.installing;
          if (!installing) return;

          installing.addEventListener("statechange", () => {
            if (installing.state === "installed") {
              trackWaiting(installing);
            }
          });
        });

        void registration.update();
      })
      .catch(() => {
        // Registration failures are non-fatal; the app stays online-only without install.
      });

    return () => {
      cancelled = true;
      navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (isStandalone) return false;

    if (isIosSafari && !deferredPrompt) {
      onOpenIosInstallHelp?.();
      return false;
    }

    if (!deferredPrompt) return false;

    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    return choice.outcome === "accepted";
  }, [deferredPrompt, isIosSafari, isStandalone, onOpenIosInstallHelp]);

  const openIosInstallHelp = useCallback(() => {
    onOpenIosInstallHelp?.();
  }, [onOpenIosInstallHelp]);

  const applyUpdate = useCallback(() => {
    const waiting = waitingWorkerRef.current ?? registrationRef.current?.waiting;
    if (!waiting) return;
    waiting.postMessage({ type: PWA_SKIP_WAITING_MESSAGE });
  }, []);

  const canInstall = !isStandalone && (deferredPrompt !== null || isIosSafari);

  const value = useMemo(
    () => ({
      isStandalone,
      isIosSafari,
      canInstall,
      updateReady,
      promptInstall,
      openIosInstallHelp,
      applyUpdate,
    }),
    [isStandalone, isIosSafari, canInstall, updateReady, promptInstall, openIosInstallHelp, applyUpdate],
  );

  return <PwaContext.Provider value={value}>{children}</PwaContext.Provider>;
}
