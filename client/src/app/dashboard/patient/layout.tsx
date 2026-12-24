import type { ReactNode } from "react";

export const instant = false;

interface PatientDashboardLayoutProps {
  children: ReactNode;
}

export default function PatientDashboardLayout({
  children,
}: PatientDashboardLayoutProps) {
  return <>{children}</>;
}
