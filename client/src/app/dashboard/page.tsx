export default function DashboardRootPage() {
  // DashboardAccessGuard redirects authenticated users to their role dashboard.
  return (
    <main className="flex min-h-[60vh] items-center justify-center">
      <p className="text-sm font-medium text-slate-600">
        Opening your dashboard...
      </p>
    </main>
  );
}
