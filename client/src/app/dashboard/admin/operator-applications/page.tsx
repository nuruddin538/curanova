import AdminDashboardShell from "@/components/dashboard/admin-dashboard-shell";
import AdminDoctorApplicationsClient from "@/components/dashboard/admin/admin-doctor-applications-client";

export default function AdminOperatorApplicationsPage() {
  return (
    <AdminDashboardShell>
      <AdminDoctorApplicationsClient initialRole="operator" />
    </AdminDashboardShell>
  );
}
