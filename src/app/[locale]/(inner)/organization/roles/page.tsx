"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useI18n, useLocaleHref } from "@/lib/i18n/hooks";
import useDocumentTitle from "@/hooks/use-document-title";
import useDebouncedState from "@/hooks/use-debounced-state";
import usePrivateRequest from "@/hooks/use-private-request";
import useHasPermission from "@/hooks/use-has-permission";
import useDepartments from "@/hooks/reference/use-departments";
import rolesApi from "@/lib/api/roles";
import getErrorMessage from "@/lib/helpers/get-error-message";
import { queryKeys } from "@/lib/api/query-keys";
import { staleTimes } from "@/lib/constants/stale-times";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";
import removeEmptyParams from "@/lib/helpers/remove-empty-params";
import { ActionIcon, Button, TextInput } from "@mantine/core";
import { Plus, Search, X } from "lucide-react";
import LayoutBox from "@/components/ui/layout-box";
import LoadingSection from "@/components/ui/sections/loading";
import ErrorSection from "@/components/ui/sections/error";
import EmptySection from "@/components/ui/sections/empty";
import NoResultsSection from "@/components/ui/sections/no-results";
import RefetchButton from "@/components/ui/refetch-button";
import RoleCard from "./components/role-card";
import useHandlePreviousFilters from "@/hooks/use-handle-previous-filters";
import SelectDepartment from "@/components/global/selections/reference-based/select-department";

const PAGE_TITLE = { en: "Roles", ar: "الأدوار" };

export default function Page() {
  const { locale, translate } = useI18n();
  const getLocalizedHref = useLocaleHref();

  useDocumentTitle(translate(PAGE_TITLE.en, PAGE_TITLE.ar), "dashboard");

  const router = useRouter();
  const urlSearchParams = useSearchParams();
  const privateRequest = usePrivateRequest();
  const canAddRole = useHasPermission(PERMISSIONS.ADD_ROLE);
  const { helpers: departmentHelpers } = useDepartments();

  const {
    value: keyword,
    debouncedValue: debouncedKeyword,
    setPendingValue: setPendingKeyword,
    setImmediateValue: setImmediateKeyword,
  } = useDebouncedState(urlSearchParams.get("keyword") || "");
  const [departmentFilter, setDepartmentFilter] = useState<string | null>(urlSearchParams.get("departmentId") || null);

  const urlParams = { keyword: debouncedKeyword, departmentId: departmentFilter };

  const params = removeEmptyParams(urlParams);
  const hasActiveFilters = Boolean(debouncedKeyword || departmentFilter);

  const { filtersChanged, updatePreviousFilters } = useHandlePreviousFilters({
    debouncedKeyword,
    departmentFilter,
  });

  const {
    data: roles,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: queryKeys.roles.list(params),
    queryFn: ({ signal }) => rolesApi.list({ privateRequest, params, signal }),
    staleTime: staleTimes.roles,
  });

  const errorMessage = error ? getErrorMessage(locale, error) : "";

  function clearFilters() {
    setImmediateKeyword("");
    setDepartmentFilter(null);
  }

  useEffect(() => {
    router.replace(`?` + new URLSearchParams(removeEmptyParams(urlParams)), { scroll: false });

    const newFilters = { debouncedKeyword, departmentFilter };
    if (filtersChanged(newFilters)) {
      updatePreviousFilters(newFilters);
    }

    window.scrollTo({ top: 0, behavior: "instant" });

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedKeyword, departmentFilter]);

  const addRoleLabel = translate("Add role", "إضافة دور");

  return (
    <LayoutBox
      header={{
        title: translate(PAGE_TITLE.en, PAGE_TITLE.ar),
        backLink: true,
        subTitle: translate(
          "View roles and their access permissions across the organization.",
          "عرض الأدوار وصلاحيات الوصول عبر المؤسسة.",
        ),
        sideElements: (
          <div className="flex items-center gap-3">
            <RefetchButton isFetching={isFetching} onRefetch={() => refetch()} />
            {canAddRole && (
              <>
                <div className="hidden sm:block">
                  <Button
                    component={Link}
                    href={getLocalizedHref("/organization/roles/new")}
                    color="haze"
                    radius="md"
                    leftSection={<Plus size={16} />}
                  >
                    {addRoleLabel}
                  </Button>
                </div>
                <div className="sm:hidden">
                  <Button
                    component={Link}
                    href={getLocalizedHref("/organization/roles/new")}
                    color="haze"
                    radius="md"
                    className="icon-square"
                    aria-label={addRoleLabel}
                    px={0}
                  >
                    <Plus size={16} />
                  </Button>
                </div>
              </>
            )}
          </div>
        ),
      }}
    >
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <TextInput
          className="min-w-0 flex-1"
          value={keyword}
          onChange={(e) => setPendingKeyword(e.currentTarget.value)}
          placeholder={translate("Search roles by name or description...", "ابحث عن الأدوار بالاسم أو الوصف...")}
          leftSection={<Search size={15} />}
          radius="md"
          rightSection={
            keyword ? (
              <ActionIcon
                variant="subtle"
                color="gray"
                size={32}
                radius="md"
                aria-label={translate("Clear search", "مسح البحث")}
                onClick={() => setImmediateKeyword("")}
              >
                <X size={15} />
              </ActionIcon>
            ) : undefined
          }
        />

        <div className="w-full sm:w-[240px] sm:shrink-0">
          <SelectDepartment
            value={departmentFilter}
            setValue={setDepartmentFilter}
            placeholder={translate("Select department...", "اختر القسم...")}
            clearable
            radius="md"
          />
        </div>
      </div>

      {!isFetching && !errorMessage && roles && roles.length > 0 ? (
        <p className="text-sm text-gray-500">{translate(`${roles.length} roles`, `${roles.length} دور`)}</p>
      ) : null}

      {isFetching ? (
        <LoadingSection message={translate("Loading roles...", "جاري تحميل الأدوار...")} />
      ) : errorMessage ? (
        <ErrorSection
          errorTitle={translate("Error loading roles", "خطأ في تحميل الأدوار")}
          errorMessage={errorMessage}
          button={{ text: translate("Try again", "حاول مرة أخرى"), onClick: () => refetch() }}
        />
      ) : roles && roles.length === 0 ? (
        hasActiveFilters ? (
          <NoResultsSection
            keyword={debouncedKeyword || translate("selected filters", "الفلاتر المحددة")}
            button={{ text: translate("Clear filters", "مسح الفلاتر"), onClick: clearFilters }}
          />
        ) : (
          <EmptySection useDefaultImg message={translate("No roles found", "لا توجد أدوار")}>
            {canAddRole ? (
              <Button
                component={Link}
                href={getLocalizedHref("/organization/roles/new")}
                color="haze"
                radius="md"
                leftSection={<Plus size={16} />}
              >
                {addRoleLabel}
              </Button>
            ) : null}
          </EmptySection>
        )
      ) : (
        roles && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {roles.map((role) => {
              const department = role.departmentId ? departmentHelpers.getDepartmentById(role.departmentId) : null;
              return (
                <RoleCard
                  key={role.id}
                  role={role}
                  departmentName={department ? translate(department.nameEn, department.nameAr) : null}
                />
              );
            })}
          </div>
        )
      )}
    </LayoutBox>
  );
}
