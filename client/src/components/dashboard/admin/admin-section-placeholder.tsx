import type { ReactNode } from "react";
import AdminDashboardShell from "@/components/dashboard/admin-dashboard-shell";

interface AdminSectionPlaceholderProps {
  title: string;
  description: string;
  children?: ReactNode;
}

export default function AdminSectionPlaceholder({
  title,
  description,
  children,
}: AdminSectionPlaceholderProps) {
  return (
    <AdminDashboardShell>
      <section className="space-y-6">
        <div>
          <p className="text-sm font-medium text-primary">
            CuraNova Administration
          </p>

          <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
            {title}
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            {description}
          </p>
        </div>

        {children}
      </section>
    </AdminDashboardShell>
  );
}
