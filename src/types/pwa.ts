export type BeforeInstallPromptEvent = Event & {
  readonly platforms: string[];
  prompt: () => Promise<void>;
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

export type PwaContextValue = {
  isStandalone: boolean;
  isIosSafari: boolean;
  canInstall: boolean;
  updateReady: boolean;
  promptInstall: () => Promise<boolean>;
  openIosInstallHelp: () => void;
  applyUpdate: () => void;
};
