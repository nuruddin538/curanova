import { Suspense } from "react";
import { redirect } from "next/navigation";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import AdminDashboardShell from "@/components/dashboard/admin-dashboard-shell";
import AdminUserManagementClient from "@/components/dashboard/admin/admin-user-management-client";

export const instant = false;

async function AdminUsersContent() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  const role = (
    session.user as typeof session.user & { role?: string }
  ).role?.toLowerCase();

  if (role !== "admin") {
    redirect("/dashboard");
  }

  return (
    <AdminDashboardShell>
      <AdminUserManagementClient />
    </AdminDashboardShell>
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center text-sm text-slate-500">
          Loading user management...
        </div>
      }
    >
      <AdminUsersContent />
    </Suspense>
  );
}
