"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { useI18n, useLocaleHref } from "@/lib/i18n/hooks";
import usePrivateRequest from "@/hooks/use-private-request";
import useHasPermission from "@/hooks/use-has-permission";
import useDebouncedState from "@/hooks/use-debounced-state";
import useDepartments from "@/hooks/reference/use-departments";
import usersApi from "@/lib/api/users";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { queryKeys } from "@/lib/api/query-keys";
import { staleTimes } from "@/lib/constants/stale-times";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import { ActionIcon, Badge, Skeleton, Table, TextInput } from "@mantine/core";
import { ExternalLink, Mail, Phone, Search } from "lucide-react";
import EmptySection from "@/components/ui/sections/empty";
import LoadingSection from "@/components/ui/sections/loading";
import ErrorSection from "@/components/ui/sections/error";
import PaginationHandler from "@/components/ui/pagination-handler";
import CopyButton from "@/components/ui/copy-button";
import { EmptyValue } from "@/components/ui/entity-details";
import removeEmptyParams from "@/lib/helpers/remove-empty-params";
import type { User } from "@/types/user";

const USERS_PER_PAGE = 25;

function UserContactActions({ user }: { user: User }) {
  const { translate } = useI18n();

  return (
    <div className="flex items-center gap-1">
      {user.email ? (
        <ActionIcon
          component="a"
          href={`mailto:${user.email}`}
          variant="subtle"
          color="haze"
          size={40}
          radius="md"
          aria-label={translate(`Email ${user.name}`, `مراسلة ${user.name}`)}
        >
          <Mail size={16} />
        </ActionIcon>
      ) : null}
      {user.phone ? (
        <ActionIcon
          component="a"
          href={`tel:${user.phone}`}
          variant="subtle"
          color="haze"
          size={40}
          radius="md"
          aria-label={translate(`Call ${user.name}`, `اتصال بـ ${user.name}`)}
        >
          <Phone size={16} />
        </ActionIcon>
      ) : null}
    </div>
  );
}

export default function RoleUsersSection({
  roleId,
  sectionId = "role-users",
  showHeading = false,
}: {
  roleId: string;
  sectionId?: string;
  showHeading?: boolean;
}) {
  const { locale, translate } = useI18n();
  const getLocalizedHref = useLocaleHref();
  const privateRequest = usePrivateRequest();
  const canReadUsers = useHasPermission(PERMISSIONS.READ_USERS);
  const { helpers: departmentHelpers, loading: departmentsLoading } = useDepartments();

  const [activePage, setActivePage] = useState(1);
  const { value: keyword, debouncedValue: debouncedKeyword, setPendingValue: setPendingKeyword } = useDebouncedState("");

  const params = removeEmptyParams({
    roleId,
    keyword: debouncedKeyword,
    page: activePage,
    limit: USERS_PER_PAGE,
  });

  useEffect(() => {
    // eslint-disable-next-line
    setActivePage(1);
  }, [debouncedKeyword]);

  const usersQuery = useQuery({
    queryKey: queryKeys.users.list(params),
    queryFn: ({ signal }) => usersApi.list({ privateRequest, params, signal }),
    staleTime: staleTimes.users,
    enabled: canReadUsers,
    placeholderData: keepPreviousData,
  });

  if (!canReadUsers) return null;

  const users = usersQuery.data?.data ?? [];
  const pagination = usersQuery.data?.pagination;
  const isFetching = usersQuery.isFetching;
  const errorMessage = usersQuery.error ? getErrorMessage(locale, usersQuery.error) : "";
  const totalRecords = pagination?.totalRecords ?? users.length;

  function getDepartmentLabel(departmentId: string | null) {
    const department = departmentHelpers.getDepartmentById(departmentId);
    return department ? translate(department.nameEn, department.nameAr) : null;
  }

  function renderUserCards() {
    return (
      <ul className="flex flex-col gap-3 md:hidden">
        {users.map((user) => {
          const departmentLabel = getDepartmentLabel(user.departmentId);
          const meta = [user.jobTitle, departmentLabel].filter(Boolean).join(" · ");

          return (
            <li key={user.id} className="rounded-2xl border border-gray-100 bg-gray-50/60 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <Link
                    href={getLocalizedHref(`/organization/users/${user.id}`)}
                    className="font-semibold text-gray-900 hover:underline"
                  >
                    {user.name}
                  </Link>
                  <div
                    className="mt-1 inline-flex items-center gap-1.5 font-mono! text-sm text-gray-600 [unicode-bidi:isolate]"
                    dir="ltr"
                  >
                    <span>{user.code}</span>
                    <CopyButton text={user.code} />
                  </div>
                  {meta ? <p className="mt-1.5 text-sm text-gray-500">{meta}</p> : null}
                </div>
                <UserContactActions user={user} />
              </div>
            </li>
          );
        })}
      </ul>
    );
  }

  function renderTable({ showContact }: { showContact: boolean }) {
    return (
      <div className={`overflow-x-auto ${showContact ? "hidden lg:block" : "hidden md:block lg:hidden"}`}>
        <Table className="text-nowrap" verticalSpacing="xs" highlightOnHover>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>{translate("Name", "الاسم")}</Table.Th>
              <Table.Th>{translate("Code", "الكود")}</Table.Th>
              <Table.Th>{translate("Job Title", "الوظيفة")}</Table.Th>
              <Table.Th>{translate("Department", "القسم")}</Table.Th>
              {showContact ? (
                <>
                  <Table.Th>{translate("Email", "البريد الإلكتروني")}</Table.Th>
                  <Table.Th>{translate("Phone", "الهاتف")}</Table.Th>
                </>
              ) : null}
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {users.map((user) => (
              <Table.Tr key={user.id} className="text-gray-600">
                <Table.Td className="font-semibold text-gray-800">
                  <Link href={getLocalizedHref(`/organization/users/${user.id}`)} className="hover:underline">
                    {user.name}
                  </Link>
                </Table.Td>
                <Table.Td>
                  <div className="inline-flex items-center gap-1.5 [unicode-bidi:isolate]" dir="ltr">
                    <span className="font-mono">{user.code}</span>
                    <CopyButton text={user.code} />
                  </div>
                </Table.Td>
                <Table.Td>{user.jobTitle || <EmptyValue />}</Table.Td>
                <Table.Td>
                  {departmentsLoading ? (
                    <Skeleton height={12} width={90} />
                  ) : (
                    getDepartmentLabel(user.departmentId) || <EmptyValue />
                  )}
                </Table.Td>
                {showContact ? (
                  <>
                    <Table.Td>{user.email || <EmptyValue />}</Table.Td>
                    <Table.Td>{user.phone || <EmptyValue />}</Table.Td>
                  </>
                ) : null}
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </div>
    );
  }

  return (
    <section id={sectionId} className="flex scroll-mt-6 flex-col gap-3">
      {showHeading ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-gray-900">{translate("Users", "المستخدمون")}</h2>
          <Badge size="sm" variant="light" color="haze" radius="md">
            {totalRecords}
          </Badge>
        </div>
      ) : null}

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <TextInput
          value={keyword}
          onChange={(event) => setPendingKeyword(event.currentTarget.value)}
          placeholder={translate("Search by name or code...", "ابحث بالاسم أو الكود...")}
          leftSection={<Search size={15} />}
          radius="md"
          className="min-w-0 flex-1"
          aria-label={translate("Search users", "بحث في المستخدمين")}
        />
        <Link
          href={getLocalizedHref(`/organization/users?roleId=${roleId}`)}
          className="text-haze-700 inline-flex min-h-9 shrink-0 items-center gap-1.5 text-sm font-medium hover:underline"
        >
          {translate("Open in Users list", "فتح في قائمة المستخدمين")}
          <ExternalLink size={14} />
        </Link>
      </div>

      {isFetching && !usersQuery.data ? (
        <LoadingSection message={translate("Loading users...", "جاري تحميل المستخدمين...")} />
      ) : errorMessage ? (
        <ErrorSection
          errorTitle={translate("Error loading users", "خطأ في تحميل المستخدمين")}
          errorMessage={errorMessage}
          button={{ text: translate("Retry", "إعادة المحاولة"), onClick: () => usersQuery.refetch() }}
        />
      ) : users.length === 0 ? (
        <EmptySection
          message={
            debouncedKeyword
              ? translate("No users match your search.", "لا يوجد مستخدمون مطابقون لبحثك.")
              : translate("No users have this role.", "لا يوجد مستخدمون بهذا الدور.")
          }
        />
      ) : (
        <>
          {renderUserCards()}
          {renderTable({ showContact: false })}
          {renderTable({ showContact: true })}

          {usersQuery.data && (
            <PaginationHandler paginatedData={usersQuery.data} activePage={activePage} setActivePage={setActivePage} />
          )}
        </>
      )}
    </section>
  );
}
