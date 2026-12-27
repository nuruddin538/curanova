import { Suspense } from "react";

import AdminDashboardShell from "@/components/dashboard/admin-dashboard-shell";
import AdminOverviewClient from "@/components/dashboard/admin/admin-overview-client";

export const instant = false;

/**
 * Role authorization is performed by the shared dashboard layout using the
 * authoritative backend user_profiles role. Admin APIs independently enforce
 * authenticate + requireAdmin, so this page does not trust Better Auth's
 * potentially stale session.user.role field.
 */
export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <p className="text-sm text-muted-foreground">
            Loading admin dashboard...
          </p>
        </div>
      }
    >
      <AdminDashboardShell>
        <AdminOverviewClient />
      </AdminDashboardShell>
    </Suspense>
  );
}
