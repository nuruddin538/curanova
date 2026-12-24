import type { ReactNode } from "react";

import DashboardAccessGuard from "./dashboard-access-guard";

// Dashboard authentication requires runtime session verification.
export const instant = false;

interface DashboardLayoutProps {
  children: ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  return <DashboardAccessGuard>{children}</DashboardAccessGuard>;
}
