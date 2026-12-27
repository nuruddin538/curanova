import type { ReactNode } from "react";

import DashboardAccessGuard from "./dashboard-access-guard";

interface DashboardLayoutProps {
  children: ReactNode;
}

/**
 * Central client-side dashboard guard.
 * The backend remains the source of truth and independently protects every API.
 */
export default function DashboardLayout({ children }: DashboardLayoutProps) {
  return <DashboardAccessGuard>{children}</DashboardAccessGuard>;
}
