"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useDisclosure, useMediaQuery } from "@mantine/hooks";
import { useI18n, useLocaleHref } from "@/lib/i18n/hooks";
import useDocumentTitle from "@/hooks/use-document-title";
import usePrivateRequest from "@/hooks/use-private-request";
import useHasPermission from "@/hooks/use-has-permission";
import useDepartments from "@/hooks/reference/use-departments";
import rolesApi from "@/lib/api/roles";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { queryKeys } from "@/lib/api/query-keys";
import { staleTimes } from "@/lib/constants/stale-times";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { Button, Menu, Tabs } from "@mantine/core";
import { ChevronDown, Copy, Pencil, Trash2 } from "lucide-react";
import PermissionGuard from "@/components/guards/permission";
import LayoutBox from "@/components/ui/layout-box";
import RefetchButton from "@/components/ui/refetch-button";
import ActionsMenu from "@/components/ui/actions-menu";
import LoadingSection from "@/components/ui/sections/loading";
import ErrorSection from "@/components/ui/sections/error";
import DeleteModal from "@/components/ui/delete-modal";
import RoleSummaryStrip from "./components/role-summary-strip";
import RoleOverviewDetails from "./components/role-overview-details";
import RolePermissionsSection from "./components/role-permissions-section";
import RoleUsersSection from "./components/role-users-section";

const PAGE_TITLE = { en: "Role Details", ar: "تفاصيل الدور" };
const ROLE_TABS = ["overview", "permissions", "users"] as const;
type RoleTab = (typeof ROLE_TABS)[number];

function isRoleTab(value: string | null): value is RoleTab {
  return ROLE_TABS.includes(value as RoleTab);
}

export default function Page() {
  const { locale, translate } = useI18n();
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const getLocalizedHref = useLocaleHref();
  const privateRequest = usePrivateRequest();
  const queryClient = useQueryClient();
  const canReadUsers = useHasPermission(PERMISSIONS.READ_USERS);
  const canUpdateRole = useHasPermission(PERMISSIONS.UPDATE_ROLE);
  const canAddRole = useHasPermission(PERMISSIONS.ADD_ROLE);
  const { helpers: departmentHelpers } = useDepartments();
  const isLgUp = useMediaQuery("(min-width: 1024px)", true, { getInitialValueInEffect: false });

  const {
    data: role,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: queryKeys.roles.detail(id),
    queryFn: ({ signal }) => rolesApi.get({ privateRequest, id, signal }),
    staleTime: staleTimes.roles,
  });

  const errorMessage = error ? getErrorMessage(locale, error) : "";

  useDocumentTitle(`${role?.name || translate(PAGE_TITLE.en, PAGE_TITLE.ar)} | ${translate("Roles", "الأدوار")}`);

  const [deleteModalOpened, { open: openDeleteModal, close: closeDeleteModal }] = useDisclosure(false);
  const [dangerZoneOpen, setDangerZoneOpen] = useState(false);

  const requestedTab = searchParams.get("tab");
  const activeTab: RoleTab = useMemo(() => {
    if (isRoleTab(requestedTab)) {
      if (requestedTab === "users" && !canReadUsers) return "overview";
      return requestedTab;
    }
    return "overview";
  }, [canReadUsers, requestedTab]);

  useEffect(() => {
    if (!requestedTab) return;
    if (isRoleTab(requestedTab) && !(requestedTab === "users" && !canReadUsers)) return;
    const params = new URLSearchParams(searchParams.toString());
    params.delete("tab");
    router.replace(`?${params.toString()}`, { scroll: false });
  }, [canReadUsers, requestedTab, router, searchParams]);

  const deleteMutation = useMutation({
    mutationFn: async () => {
      if (!role) return;
      await rolesApi.delete({ privateRequest, id: role.id });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.roles.all });
      router.push(getLocalizedHref("/organization/roles"));
    },
  });

  const deleteError = deleteMutation.error ? getErrorMessage(locale, deleteMutation.error) : "";
  const hasAssignedUsers = (role?.assignedUserCount ?? 0) > 0;
  const assignedUserCount = role?.assignedUserCount ?? 0;
  const permissionCount = role?.permissions?.length ?? 0;

  const departmentName = useMemo(() => {
    if (!role?.departmentId) return null;
    const department = departmentHelpers.getDepartmentById(role.departmentId);
    return department ? translate(department.nameEn, department.nameAr) : null;
  }, [departmentHelpers, role?.departmentId, translate]);

  function handleRetry() {
    refetch();
    if (canReadUsers) queryClient.invalidateQueries({ queryKey: queryKeys.users.lists() });
  }

  function handleCloseDeleteModal() {
    closeDeleteModal();
    setTimeout(() => {
      deleteMutation.reset();
    }, 250);
  }

  function setTab(tab: RoleTab) {
    const params = new URLSearchParams(searchParams.toString());
    if (tab === "overview") params.delete("tab");
    else params.set("tab", tab);
    router.replace(`?${params.toString()}`, { scroll: false });
  }

  function goToPermissions() {
    if (isLgUp) {
      document.getElementById("role-permissions")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    setTab("permissions");
  }

  function goToUsers() {
    if (!canReadUsers) return;
    if (isLgUp) {
      document.getElementById("role-users")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    setTab("users");
  }

  const editLabel = translate("Edit role", "تعديل الدور");
  const duplicateLabel = translate("Duplicate", "نسخ");

  function renderDeleteSection() {
    return (
      <PermissionGuard permission={PERMISSIONS.DELETE_ROLE}>
        <section className="mt-4">
          <button
            type="button"
            onClick={() => setDangerZoneOpen((open) => !open)}
            aria-expanded={dangerZoneOpen}
            className="flex min-h-10 items-center gap-1.5 text-sm text-gray-500 transition-colors hover:text-gray-700"
          >
            <ChevronDown
              size={16}
              className={`transition-transform ${dangerZoneOpen ? "rotate-0" : "-rotate-90 rtl:rotate-90"}`}
              aria-hidden
            />
            {translate("Advanced", "خيارات متقدمة")}
          </button>

          {dangerZoneOpen && role && (
            <div className="border-clay-50 bg-clay-50/40 mt-2.5 rounded-xl border p-4">
              <h3 className="text-clay-700 text-sm font-semibold">{translate("Delete role", "حذف الدور")}</h3>
              <p className="text-clay-600/80 mt-1.5 text-sm">
                {translate(
                  "Permanently delete this role. Only allowed when no users are assigned to it.",
                  "حذف هذا الدور نهائيًا. يُسمح بذلك فقط عندما لا يكون أي مستخدم معيّنًا إليه.",
                )}
              </p>
              {hasAssignedUsers ? (
                <p className="text-clay-700 mt-2 text-sm">
                  {assignedUserCount === 1
                    ? translate(
                        "1 user is assigned to this role, including deleted accounts. Reassign them first.",
                        "مستخدم واحد معيّن لهذا الدور، بما في ذلك الحسابات المحذوفة. أعد تعيينه أولاً.",
                      )
                    : translate(
                        `${assignedUserCount} users are assigned to this role, including deleted accounts. Reassign them first.`,
                        `${assignedUserCount} مستخدمون معيّنون لهذا الدور، بما في ذلك الحسابات المحذوفة. أعد تعيينهم أولاً.`,
                      )}{" "}
                  <button type="button" className="font-medium underline" onClick={goToUsers}>
                    {translate("View users", "عرض المستخدمين")}
                  </button>
                </p>
              ) : null}
              <Button
                mt="md"
                color="clay"
                variant="light"
                radius="md"
                leftSection={<Trash2 size={15} />}
                disabled={hasAssignedUsers}
                onClick={() => {
                  deleteMutation.reset();
                  openDeleteModal();
                }}
              >
                {translate("Delete this role", "حذف هذا الدور")}
              </Button>
            </div>
          )}
        </section>
      </PermissionGuard>
    );
  }

  function renderOverview() {
    if (!role) return null;
    return (
      <div className="flex flex-col gap-4">
        <RoleOverviewDetails role={role} />
        {renderDeleteSection()}
      </div>
    );
  }

  return (
    <LayoutBox
      header={{
        title: role?.name || translate(PAGE_TITLE.en, PAGE_TITLE.ar),
        subTitle: role?.description || undefined,
        backLink: true,
        sideElements: (
          <div className="flex items-center gap-3">
            <RefetchButton isFetching={isFetching} onRefetch={handleRetry} />
            {role && canUpdateRole && (
              <>
                <div className="hidden sm:block">
                  <Button
                    component={Link}
                    href={getLocalizedHref(`/organization/roles/${id}/edit`)}
                    color="haze"
                    radius="md"
                    leftSection={<Pencil size={16} />}
                  >
                    {editLabel}
                  </Button>
                </div>
                <div className="sm:hidden">
                  <Button
                    component={Link}
                    href={getLocalizedHref(`/organization/roles/${id}/edit`)}
                    color="haze"
                    radius="md"
                    className="icon-square"
                    aria-label={editLabel}
                    px={0}
                  >
                    <Pencil size={16} />
                  </Button>
                </div>
              </>
            )}
            {role && canAddRole && (
              <>
                <div className="hidden sm:block">
                  <Button
                    component={Link}
                    href={getLocalizedHref(`/organization/roles/new?from=${id}`)}
                    variant="light"
                    color="haze"
                    radius="md"
                    leftSection={<Copy size={16} />}
                  >
                    {duplicateLabel}
                  </Button>
                </div>
                <div className="sm:hidden">
                  <ActionsMenu>
                    <Menu.Item
                      component={Link}
                      href={getLocalizedHref(`/organization/roles/new?from=${id}`)}
                      leftSection={<Copy size={14} />}
                    >
                      {duplicateLabel}
                    </Menu.Item>
                  </ActionsMenu>
                </div>
              </>
            )}
          </div>
        ),
      }}
    >
      {isFetching ? (
        <LoadingSection message={translate("Loading role details...", "جاري تحميل تفاصيل الدور...")} />
      ) : errorMessage ? (
        <ErrorSection
          errorTitle={translate("Error loading role", "خطأ في تحميل الدور")}
          errorMessage={errorMessage}
          button={{ text: translate("Retry", "إعادة المحاولة"), onClick: handleRetry }}
        />
      ) : (
        role && (
          <>
            <RoleSummaryStrip
              permissionCount={permissionCount}
              assignedUserCount={assignedUserCount}
              maxDiscountPct={role.maxDiscountPct}
              departmentName={departmentName}
              canReadUsers={canReadUsers}
              onPermissionsClick={goToPermissions}
              onUsersClick={goToUsers}
            />

            {isLgUp ? (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <aside className="flex flex-col gap-4 lg:sticky lg:top-6 lg:self-start">{renderOverview()}</aside>
                <div className="flex flex-col gap-6 lg:col-span-2">
                  <RolePermissionsSection permissions={role.permissions} />
                  <RoleUsersSection roleId={role.id} />
                </div>
              </div>
            ) : (
              <Tabs value={activeTab} onChange={(value) => value && setTab(value as RoleTab)} color="haze">
                <Tabs.List className="flex-nowrap overflow-x-auto">
                  <Tabs.Tab value="overview">{translate("Overview", "نظرة عامة")}</Tabs.Tab>
                  <Tabs.Tab value="permissions">
                    {translate(`Permissions (${permissionCount})`, `الصلاحيات (${permissionCount})`)}
                  </Tabs.Tab>
                  {canReadUsers && (
                    <Tabs.Tab value="users">
                      {translate(`Users (${assignedUserCount})`, `المستخدمون (${assignedUserCount})`)}
                    </Tabs.Tab>
                  )}
                </Tabs.List>

                <Tabs.Panel value="overview" pt="md">
                  {renderOverview()}
                </Tabs.Panel>
                <Tabs.Panel value="permissions" pt="md">
                  <RolePermissionsSection permissions={role.permissions} />
                </Tabs.Panel>
                {canReadUsers && (
                  <Tabs.Panel value="users" pt="md">
                    <RoleUsersSection roleId={role.id} />
                  </Tabs.Panel>
                )}
              </Tabs>
            )}

            <DeleteModal
              opened={deleteModalOpened}
              onClose={handleCloseDeleteModal}
              title={translate("Delete role?", "حذف الدور؟")}
              subTitle={
                hasAssignedUsers
                  ? translate(
                      `"${role.name}" still has ${role.assignedUserCount} assigned user(s), including deleted accounts. Reassign or remove them before deleting.`,
                      `لا يزال الدور "${role.name}" معيّنًا لـ ${role.assignedUserCount} مستخدم(ين)، بما في ذلك الحسابات المحذوفة. أعد تعيينهم أو أزلهم قبل الحذف.`,
                    )
                  : translate(
                      `You're about to permanently delete "${role.name}".`,
                      `أنت على وشك حذف الدور "${role.name}" نهائيًا.`,
                    )
              }
              warning={
                hasAssignedUsers ? undefined : translate("This action cannot be undone.", "هذا الإجراء لا يمكن التراجع عنه.")
              }
              action={() => deleteMutation.mutate()}
              loading={deleteMutation.isPending}
              error={deleteError}
              disabled={hasAssignedUsers}
            />
          </>
        )
      )}
    </LayoutBox>
  );
}
