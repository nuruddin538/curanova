import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import AdminDashboardShell from "@/components/dashboard/admin-dashboard-shell";
import AdminAuditLogManagementClient from "@/components/dashboard/admin/admin-audit-log-management-client";

export const instant = false;

async function AdminAuditLogsContent() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/login");
  }

  const user = session.user as typeof session.user & {
    role?: string;
  };

  if (user.role?.toLowerCase() !== "admin") {
    redirect("/dashboard");
  }

  return (
    <AdminDashboardShell>
      <AdminAuditLogManagementClient />
    </AdminDashboardShell>
  );
}

export default function AdminAuditLogsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="size-8 animate-spin rounded-full border-2 border-teal-700 border-t-transparent" />
          <span className="sr-only">Loading audit logs...</span>
        </div>
      }
    >
      <AdminAuditLogsContent />
    </Suspense>
  );
}
