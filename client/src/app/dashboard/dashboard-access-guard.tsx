"use client";

import { Suspense, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AlertCircle, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { useSession } from "@/lib/auth.client";
import { useAuth } from "@/providers/auth-provider";

interface DashboardAccessGuardProps {
  children: React.ReactNode;
}

const dashboardRoutes: Record<string, string> = {
  admin: "/dashboard/admin",
  doctor: "/dashboard/doctor",
  operator: "/dashboard/operator",
  patient: "/dashboard/patient",
};

const SUPPORT_ALLOWED_ROLES = ["patient", "doctor", "operator"] as const;

function DashboardAccessGuardContent({ children }: DashboardAccessGuardProps) {
  const router = useRouter();
  const pathname = usePathname();

  const { data: session, isPending } = useSession();
  const { user, isLoading, error, refreshUser } = useAuth();

  const sessionUserId = session?.user?.id;
  const isAuthenticated = Boolean(sessionUserId);
  const isAuthReady = !isPending && !isLoading;

  const pathParts = pathname.split("/").filter(Boolean);
  const requestedRole = pathParts[1] ?? "";
  const isSharedSupportRoute =
    pathParts[0] === "dashboard" && pathParts[1] === "support";
  const isValidDashboard =
    isSharedSupportRoute || Object.hasOwn(dashboardRoutes, requestedRole);

  const canAccessSupport = Boolean(
    user && SUPPORT_ALLOWED_ROLES.some((role) => role === user.role)
  );

  const hasAccess = Boolean(
    isAuthReady &&
      isAuthenticated &&
      user &&
      (isSharedSupportRoute ? canAccessSupport : user.role === requestedRole)
  );

  useEffect(() => {
    if (isPending || isLoading) return;

    if (!isAuthenticated) {
      router.replace(`/login?callbackUrl=${encodeURIComponent(pathname)}`);
      return;
    }

    if (error || !user) return;

    const userDashboard = dashboardRoutes[user.role];

    if (!userDashboard) {
      router.replace("/");
      return;
    }

    if (isSharedSupportRoute) {
      if (!canAccessSupport) {
        toast.error(
          "Your account is not authorized to create support tickets."
        );
        router.replace(userDashboard);
      }
      return;
    }

    if (user.role !== requestedRole) {
      toast.error("You are not authorized to access this dashboard.");
      router.replace(userDashboard);
    }
  }, [
    isPending,
    isLoading,
    isAuthenticated,
    error,
    user,
    requestedRole,
    pathname,
    router,
    isSharedSupportRoute,
    canAccessSupport,
  ]);

  const handleRetry = async () => {
    const updatedUser = await refreshUser();

    if (updatedUser) {
      toast.success("Account verification successful.");
    } else {
      toast.error("Unable to verify your account. Please try again.");
    }
  };

  if (!isValidDashboard) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <div className="text-center">
          <AlertCircle className="mx-auto size-12 text-amber-500" />
          <h2 className="mt-4 text-xl font-semibold text-slate-900">
            Invalid dashboard
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            The requested dashboard does not exist.
          </p>
        </div>
      </div>
    );
  }

  if (isPending || isLoading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
        <Loader2 className="size-9 animate-spin text-emerald-600" />
        <p className="text-sm font-medium text-slate-600">
          Verifying your account permissions...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <AlertCircle className="mx-auto size-12 text-amber-500" />
          <h2 className="mt-4 text-xl font-semibold text-slate-900">
            Account verification failed
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            We could not verify your account permissions. Please try again.
          </p>
          <button
            type="button"
            onClick={handleRetry}
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
          >
            <RefreshCw size={16} />
            Retry verification
          </button>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user || !hasAccess) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  return <>{children}</>;
}

function DashboardAccessFallback() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
      <Loader2 className="size-9 animate-spin text-emerald-600" />
      <p className="text-sm font-medium text-slate-600">Loading dashboard...</p>
    </div>
  );
}

export default function DashboardAccessGuard({
  children,
}: DashboardAccessGuardProps) {
  return (
    <Suspense fallback={<DashboardAccessFallback />}>
      <DashboardAccessGuardContent>{children}</DashboardAccessGuardContent>
    </Suspense>
  );
}
