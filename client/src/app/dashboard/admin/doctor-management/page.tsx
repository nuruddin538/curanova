import AdminDashboardShell from "@/components/dashboard/admin-dashboard-shell";
import AdminDoctorManagementClient from "@/components/dashboard/admin/admin-doctor-management-client";

export default function AdminDoctorManagementPage() {
  return (
    <AdminDashboardShell>
      <AdminDoctorManagementClient />
    </AdminDashboardShell>
  );
}
