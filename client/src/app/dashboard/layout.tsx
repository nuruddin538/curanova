import type { ReactNode } from "react";

import DashboardAccessGuard from "./dashboard-access-guard";

interface DashboardLayoutProps {
  children: ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  return <DashboardAccessGuard>{children}</DashboardAccessGuard>;
}
