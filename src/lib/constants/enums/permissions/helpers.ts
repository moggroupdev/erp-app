import type { Locale } from "@/lib/i18n/types";
import { translate } from "@/lib/i18n/utils";
import { PERMISSION_LABELS } from "./derived";
import { APP_PERMISSION_VALUES, type Permission } from "./values";

export function getPermissionLabel(permission: Permission, locale: Locale) {
  if (!PERMISSION_LABELS[permission]) {
    console.warn(`Permission \`${permission}\` does not exist in predefined labels.`);
    return permission;
  }
  return translate(locale, PERMISSION_LABELS[permission].label.en, PERMISSION_LABELS[permission].label.ar);
}

export function isValidPermission(permission: string): permission is Permission {
  return (APP_PERMISSION_VALUES as readonly string[]).includes(permission);
}
