import { Suspense } from "react";
import { redirect } from "next/navigation";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import AdminDashboardShell from "@/components/dashboard/admin-dashboard-shell";
import AdminOverviewClient from "@/components/dashboard/admin/admin-overview-client";

export const instant = false;

async function AdminDashboardContent() {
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
      <AdminOverviewClient />
    </AdminDashboardShell>
  );
}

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
      <AdminDashboardContent />
    </Suspense>
  );
}
