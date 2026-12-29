import AdminDashboardShell from "@/components/dashboard/admin-dashboard-shell";
import AdminDoctorApplicationsClient from "@/components/dashboard/admin/admin-doctor-applications-client";

export default function AdminDoctorApplicationsPage() {
  return (
    <AdminDashboardShell>
      <AdminDoctorApplicationsClient initialRole="doctor" />
    </AdminDashboardShell>
  );
}
