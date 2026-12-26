import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import AdminDashboardShell from "@/components/dashboard/admin-dashboard-shell";
import AdminDepartmentManagementClient from "@/components/dashboard/admin/admin-department-management-client";

export const instant = false;

async function AdminDepartmentsContent() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  const role = (
    session.user as typeof session.user & {
      role?: string;
    }
  ).role?.toLowerCase();

  if (role !== "admin") {
    redirect("/dashboard");
  }

  return (
    <AdminDashboardShell>
      <AdminDepartmentManagementClient />
    </AdminDashboardShell>
  );
}

export default function AdminDepartmentsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      }
    >
      <AdminDepartmentsContent />
    </Suspense>
  );
}
