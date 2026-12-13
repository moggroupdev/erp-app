"use client";

import { createContext } from "react";
import type { PwaContextValue } from "@/types/pwa";

const PwaContext = createContext<PwaContextValue>({
  isStandalone: false,
  isIosSafari: false,
  canInstall: false,
  updateReady: false,
  promptInstall: async () => false,
  openIosInstallHelp: () => {},
  applyUpdate: () => {},
});

export default PwaContext;
