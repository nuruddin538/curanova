import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import AdminDashboardShell from "@/components/dashboard/admin-dashboard-shell";
import AdminClinicManagementClient from "@/components/dashboard/admin/admin-clinic-management-client";

export const instant = false;

async function AdminClinicsContent() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  const role = (
    session.user as typeof session.user & { role?: string }
  ).role?.toLowerCase();
  if (role !== "admin") redirect("/dashboard");
  return (
    <AdminDashboardShell>
      <AdminClinicManagementClient />
    </AdminDashboardShell>
  );
}

export default function AdminClinicsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      }
    >
      <AdminClinicsContent />
    </Suspense>
  );
}
