import type { PermissionDomainDefinition } from "../types";

export const ORGANIZATION_DOMAIN = {
  domain: "organization",
  label: { en: "Organization", ar: "المؤسسة" },
  resources: [
    {
      key: "users",
      label: { en: "Users", ar: "المستخدمون" },
      permissions: {
        read_users: { en: "View users", ar: "عرض المستخدمين" },
        lookup_users: { en: "Look up users", ar: "البحث عن المستخدمين" },
        add_user: { en: "Add user", ar: "إضافة مستخدم" },
        update_user: { en: "Update user", ar: "تحديث مستخدم" },
        delete_user: { en: "Delete user", ar: "حذف مستخدم" },
        print_users_list: { en: "Print users list", ar: "طباعة قائمة المستخدمين" },
      },
    },
    {
      key: "roles",
      label: { en: "Roles", ar: "الأدوار" },
      permissions: {
        read_roles: { en: "View roles", ar: "عرض الأدوار" },
        add_role: { en: "Add role", ar: "إضافة دور" },
        update_role: { en: "Update role", ar: "تحديث دور" },
        delete_role: { en: "Delete role", ar: "حذف دور" },
      },
    },
    {
      key: "departments",
      label: { en: "Departments", ar: "الأقسام" },
      permissions: {
        read_departments: { en: "View departments", ar: "عرض الأقسام" },
        add_department: { en: "Add department", ar: "إضافة قسم" },
        update_department: { en: "Update department", ar: "تحديث قسم" },
        read_production_department_managers: {
          en: "View production department managers",
          ar: "عرض مدراء أقسام الإنتاج",
        },
        update_production_department_managers: {
          en: "Update production department managers",
          ar: "تحديث مدراء أقسام الإنتاج",
        },
      },
    },
    {
      key: "audit_logs",
      label: { en: "Audit logs", ar: "السجلات" },
      permissions: {
        read_audit_logs: { en: "View audit logs", ar: "عرض سجلات التدقيق" },
      },
    },
  ],
} as const satisfies PermissionDomainDefinition;
