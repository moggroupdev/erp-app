import {
  sidebarConfig,
  type SidebarLeafConfig,
} from "@/components/global/inner-sidabar/components/config";
import toAppRelativePath from "@/lib/helpers/to-app-relative-path";

export type SidebarPageMatch = {
  label: { en: string; ar: string };
  href: string;
};

function isGroup(entry: (typeof sidebarConfig)[number]): entry is Extract<(typeof sidebarConfig)[number], { items: SidebarLeafConfig[] }> {
  return "items" in entry && Array.isArray(entry.items);
}

/** Match a stored role home URL to a sidebar page label. */
export function findSidebarPageByHref(homeUrl: string | null | undefined): SidebarPageMatch | null {
  if (!homeUrl?.trim()) return null;

  const normalized = toAppRelativePath(homeUrl) ?? (homeUrl.startsWith("/") ? homeUrl : `/${homeUrl}`);

  for (const entry of sidebarConfig) {
    if (isGroup(entry)) {
      for (const item of entry.items) {
        if (item.href === normalized) {
          return { label: item.label, href: item.href };
        }
      }
      if (entry.href === normalized) {
        return { label: entry.label, href: entry.href };
      }
      continue;
    }

    if (entry.href === normalized) {
      return { label: entry.label, href: entry.href };
    }
  }

  return null;
}
