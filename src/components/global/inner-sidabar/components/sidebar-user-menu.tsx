"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, Collapse, Menu } from "@mantine/core";
import { localeNames } from "@/lib/i18n/config";
import { useUser } from "@/contexts/user/hook";
import useLogout from "@/hooks/use-logout";
import usePwa from "@/hooks/use-pwa";
import { useI18n, useLocaleHref, useLocaleSwitch } from "@/lib/i18n/hooks";
import { ChevronDown, Download, Globe, LogOut, UserCircle2 } from "lucide-react";

export default function SidebarUserMenu({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const { translate } = useI18n();
  const { nextLocale, switchLocale } = useLocaleSwitch();
  const getLocalizedHref = useLocaleHref();

  const { user } = useUser();
  const logout = useLogout();
  const { canInstall, promptInstall } = usePwa();

  const [isOpen, setIsOpen] = useState(false);

  if (!user) return null;

  return (
    <div className="z-50 mt-auto shrink-0 border-t border-gray-200 px-3 pt-2 pb-3">
      {collapsed ? (
        <Menu withArrow shadow="md" radius="lg" width={200} offset={14}>
          <Menu.Target>
            <button
              type="button"
              title={user.name}
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-gray-200/75 text-gray-800 hover:bg-gray-200`}
            >
              <UserCircle2 size={20} />
            </button>
          </Menu.Target>

          <Menu.Dropdown>
            <Menu.Label>
              <div className="truncate text-sm font-medium text-gray-800">{user.name}</div>
            </Menu.Label>

            <Menu.Divider />

            <Menu.Item type="button" color="dark" onClick={() => switchLocale()} leftSection={<Globe size={15} />}>
              {translate("Switch Language", "تغيير اللغة")}
            </Menu.Item>

            <Menu.Item
              component={Link}
              color="dark"
              href={getLocalizedHref("/profile")}
              leftSection={<UserCircle2 size={15} />}
              onClick={() => onNavigate?.()}
            >
              {translate("Profile", "الملف الشخصي")}
            </Menu.Item>

            {canInstall ? (
              <Menu.Item
                type="button"
                color="dark"
                leftSection={<Download size={15} />}
                onClick={() => {
                  onNavigate?.();
                  void promptInstall();
                }}
              >
                {translate("Install app", "تثبيت التطبيق")}
              </Menu.Item>
            ) : null}

            <Menu.Item
              color="clay"
              type="button"
              leftSection={<LogOut size={15} className={translate("rotate-180", "")} />}
              onClick={async () => {
                await logout({ redirectToLogin: true, preserveRedirect: false });
              }}
            >
              {translate("Logout", "تسجيل الخروج")}
            </Menu.Item>
          </Menu.Dropdown>
        </Menu>
      ) : (
        <>
          <button
            type="button"
            onClick={() => setIsOpen((current) => !current)}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start text-gray-800 transition-colors hover:bg-gray-200 ${isOpen ? "bg-gray-200/75" : ""}`}
          >
            <UserCircle2 size={21} className="mx-1" />

            <div className="flex flex-1 flex-col gap-1">
              <div className="truncate text-sm font-semibold text-gray-800">{user.name}</div>
              <div className="truncate font-mono text-xs text-gray-500">{user.code}</div>
            </div>

            <ChevronDown size={15} className={`shrink-0 text-gray-500 transition-transform ${isOpen ? "" : "rotate-180"}`} />
          </button>

          <Collapse in={isOpen}>
            <div className="ms-6 mt-2 flex flex-col gap-2 border-s border-gray-200 bg-white ps-3">
              <Button
                title={localeNames[nextLocale]}
                type="button"
                variant="subtle"
                color="dark"
                radius="md"
                fullWidth
                justify="flex-start"
                leftSection={<Globe size={15} />}
                onClick={() => switchLocale(() => setIsOpen(false))}
              >
                {translate("Switch Language", "تغيير اللغة")}
              </Button>

              <Link
                href={getLocalizedHref("/profile")}
                onClick={() => {
                  setIsOpen(false);
                  onNavigate?.();
                }}
              >
                <Button
                  type="button"
                  variant="subtle"
                  color="dark"
                  radius="md"
                  fullWidth
                  justify="flex-start"
                  leftSection={<UserCircle2 size={15} />}
                >
                  {translate("Profile", "الملف الشخصي")}
                </Button>
              </Link>

              {canInstall ? (
                <Button
                  type="button"
                  variant="subtle"
                  color="dark"
                  radius="md"
                  fullWidth
                  justify="flex-start"
                  leftSection={<Download size={15} />}
                  onClick={() => {
                    setIsOpen(false);
                    onNavigate?.();
                    void promptInstall();
                  }}
                >
                  {translate("Install app", "تثبيت التطبيق")}
                </Button>
              ) : null}

              <Button
                type="button"
                variant="subtle"
                color="clay"
                radius="md"
                fullWidth
                justify="flex-start"
                leftSection={<LogOut size={15} className={translate("rotate-180", "")} />}
                onClick={async () => {
                  setIsOpen(false);
                  await logout({ redirectToLogin: true, preserveRedirect: false });
                }}
              >
                {translate("Logout", "تسجيل الخروج")}
              </Button>
            </div>
          </Collapse>
        </>
      )}
    </div>
  );
}
