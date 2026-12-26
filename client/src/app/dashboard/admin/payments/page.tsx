import { headers } from "next/headers";
import { redirect } from "next/navigation";

import AdminDashboardShell from "@/components/dashboard/admin-dashboard-shell";
import AdminPaymentManagementClient from "@/components/dashboard/admin/admin-payment-management-client";
import { auth } from "@/lib/auth";

export const instant = false;

export default async function AdminPaymentsPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  if (session.user.role !== "admin") {
    redirect("/dashboard");
  }

  return (
    <AdminDashboardShell>
      <AdminPaymentManagementClient />
    </AdminDashboardShell>
  );
}
