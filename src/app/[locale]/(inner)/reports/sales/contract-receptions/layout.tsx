import PermissionGuard from "@/components/guards/permission";
import { PERMISSIONS } from "@/lib/constants/enums/permissions";

export default async function Layout({ children }: { children: React.ReactNode }) {
  return (
    <PermissionGuard permission={PERMISSIONS.READ_SALES_CONTRACT_RECEPTION_REPORT} isForPage>
      {children}
    </PermissionGuard>
  );
}
