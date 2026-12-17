import "@mantine/core/styles.css";
import "@mantine/dates/styles.css";
import "@mantine/dropzone/styles.css";
import "@/app/globals.css";

import type { Metadata, Viewport } from "next";
import type { LocaleLayoutProps } from "@/lib/i18n/types";
import { mantineHtmlProps } from "@mantine/core";
import { MantineColorSchemeScript } from "@/components/mantine/color-scheme-script";
import MantineDatesProvider from "@/components/mantine/dates-provider";
import MantineThemeProvider from "@/components/mantine/provider";
import { getI18nFromParams } from "@/lib/i18n/utils";
import { locales } from "@/lib/i18n/config";
import { APP_NAME, NAVY_WASH } from "@/lib/constants/global";
import { Alexandria } from "next/font/google";
import { Toaster } from "sonner";
import QueryProvider from "@/providers/query";
import UserProvider from "@/contexts/user/provider";
import PwaProvider from "@/components/pwa/pwa-provider";
import ScrollToTop from "@/components/layouts/scroll-to-top";

export const metadata: Metadata = {
  applicationName: APP_NAME,
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: "black-translucent" },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  themeColor: NAVY_WASH,
  viewportFit: "cover",
};

const alexandria = Alexandria({
  subsets: ["arabic", "latin"],
  variable: "--font-alexandria",
});

// Generate static paths for each locale at build time (SSG)
export async function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function RootLayout({ params, children }: Readonly<LocaleLayoutProps>) {
  const { locale, translate, translation } = await getI18nFromParams(params);

  return (
    <html
      lang={locale}
      dir={translation.dir}
      className={`${alexandria.variable} ${alexandria.className}`}
      {...mantineHtmlProps}
    >
      <head>
        <MantineColorSchemeScript />
      </head>
      <body style={{ height: "101vh" }} suppressHydrationWarning>
        <QueryProvider>
          <UserProvider>
            <MantineThemeProvider>
              <PwaProvider>
                <ScrollToTop />
                <MantineDatesProvider locale={locale}>{children}</MantineDatesProvider>
                <Toaster
                  richColors
                  position={translate("bottom-right", "bottom-left") as "bottom-right" | "bottom-left"}
                  dir={translation.dir as "auto" | "ltr" | "rtl"}
                />
              </PwaProvider>
            </MantineThemeProvider>
          </UserProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
