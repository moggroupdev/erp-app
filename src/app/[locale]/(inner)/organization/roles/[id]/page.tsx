"use client";

import { useEffect, useMemo } from "react";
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
import { Copy, Pencil } from "lucide-react";
import LayoutBox from "@/components/ui/layout-box";
import RefetchButton from "@/components/ui/refetch-button";
import ActionsMenu from "@/components/ui/actions-menu";
import LoadingSection from "@/components/ui/sections/loading";
import ErrorSection from "@/components/ui/sections/error";
import DeleteModal from "@/components/ui/delete-modal";
import RoleProfileBand from "./components/role-profile-band";
import RolePermissionsSection from "./components/role-permissions-section";
import RoleUsersSection from "./components/role-users-section";

const PAGE_TITLE = { en: "Role Details", ar: "تفاصيل الدور" };
const ROLE_TABS = ["permissions", "users"] as const;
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

  const requestedTab = searchParams.get("tab");
  const activeTab: RoleTab = useMemo(() => {
    if (requestedTab === "users" && canReadUsers) return "users";
    return "permissions";
  }, [canReadUsers, requestedTab]);

  useEffect(() => {
    if (!requestedTab) return;
    if (isRoleTab(requestedTab) && !(requestedTab === "users" && !canReadUsers)) {
      if (requestedTab === "permissions") {
        const params = new URLSearchParams(searchParams.toString());
        params.delete("tab");
        router.replace(`?${params.toString()}`, { scroll: false });
      }
      return;
    }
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
    if (tab === "permissions") params.delete("tab");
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
          <div className="flex flex-col gap-6">
            <RoleProfileBand
              role={role}
              departmentName={departmentName}
              canReadUsers={canReadUsers}
              onPermissionsClick={goToPermissions}
              onUsersClick={goToUsers}
              onDeleteClick={() => {
                deleteMutation.reset();
                openDeleteModal();
              }}
            />

            {isLgUp ? (
              <div className="flex flex-col gap-8">
                <RolePermissionsSection permissions={role.permissions} showHeading />
                <RoleUsersSection roleId={role.id} showHeading />
              </div>
            ) : (
              <Tabs value={activeTab} onChange={(value) => value && setTab(value as RoleTab)} color="haze">
                <Tabs.List className="flex-nowrap overflow-x-auto">
                  <Tabs.Tab value="permissions">
                    {translate(`Permissions (${permissionCount})`, `الصلاحيات (${permissionCount})`)}
                  </Tabs.Tab>
                  {canReadUsers && (
                    <Tabs.Tab value="users">
                      {translate(`Users (${assignedUserCount})`, `المستخدمون (${assignedUserCount})`)}
                    </Tabs.Tab>
                  )}
                </Tabs.List>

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
          </div>
        )
      )}
    </LayoutBox>
  );
}
