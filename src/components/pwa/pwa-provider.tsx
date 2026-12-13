"use client";

import { useCallback } from "react";
import { useDisclosure } from "@mantine/hooks";
import PwaContextProvider from "@/contexts/pwa/provider";
import UpdateBanner from "./update-banner";
import IosInstallModal from "./ios-install-modal";

export default function PwaProvider({ children }: { children: React.ReactNode }) {
  const [iosHelpOpened, { open: openIosHelp, close: closeIosHelp }] = useDisclosure(false);

  const handleOpenIosInstallHelp = useCallback(() => {
    openIosHelp();
  }, [openIosHelp]);

  return (
    <PwaContextProvider onOpenIosInstallHelp={handleOpenIosInstallHelp}>
      {children}
      <UpdateBanner />
      <IosInstallModal opened={iosHelpOpened} onClose={closeIosHelp} />
    </PwaContextProvider>
  );
}
