"use client";

import { useCallback, useEffect, useState } from "react";

import {
  Search,
  RefreshCw,
  Users,
  UserRound,
  ShieldCheck,
  Stethoscope,
  Building2,
  ChevronLeft,
  ChevronRight,
  X,
  Eye,
  Ban,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Mail,
  Phone,
  CalendarDays,
  ShieldAlert,
} from "lucide-react";

import { toast } from "sonner";

import {
  getAdminUsers,
  getAdminUserDetails,
  updateAdminUserRole,
  updateAdminUserStatus,
  type AdminUser,
  type AdminUserDetails,
  type AdminUserRole,
  type AdminUserStatus,
} from "@/lib/api/admin-users";

type ConfirmationAction =
  | {
      type: "status";
      user: AdminUser;
      value: AdminUserStatus;
    }
  | {
      type: "role";
      user: AdminUser;
      value: Exclude<AdminUserRole, "admin">;
    };

const roleLabels: Record<AdminUserRole, string> = {
  patient: "Patient",
  doctor: "Doctor",
  operator: "Operator",
  admin: "Admin",
};

const roleStyles: Record<AdminUserRole, string> = {
  patient: "bg-sky-50 text-sky-700 ring-sky-200",
  doctor: "bg-violet-50 text-violet-700 ring-violet-200",
  operator: "bg-amber-50 text-amber-700 ring-amber-200",
  admin: "bg-rose-50 text-rose-700 ring-rose-200",
};

const statusStyles: Record<AdminUserStatus, string> = {
  active: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  suspended: "bg-red-50 text-red-700 ring-red-200",
};

function formatDate(value?: string) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return new Intl.DateTimeFormat("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function RoleBadge({ role }: { role: AdminUserRole }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${roleStyles[role]}`}
    >
      {roleLabels[role]}
    </span>
  );
}

function StatusBadge({ status }: { status: AdminUserStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyles[status]}`}
    >
      <span
        className={`mr-1.5 h-1.5 w-1.5 rounded-full ${
          status === "active" ? "bg-emerald-500" : "bg-red-500"
        }`}
      />
      {status === "active" ? "Active" : "Suspended"}
    </span>
  );
}

function UserAvatar({
  user,
  size = "normal",
}: {
  user: Pick<AdminUser, "name" | "avatarUrl">;
  size?: "normal" | "large";
}) {
  const dimension =
    size === "large" ? "h-14 w-14 text-lg" : "h-10 w-10 text-sm";

  return (
    <div
      className={`${dimension} flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-teal-50 font-bold text-teal-700`}
    >
      {user.avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={user.avatarUrl}
          alt={user.name}
          className="h-full w-full object-cover"
        />
      ) : (
        getInitials(user.name || "U")
      )}
    </div>
  );
}

export default function AdminUserManagementClient({
  initialRole = "all",
}: {
  initialRole?: string;
}) {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState(initialRole);
  const [statusFilter, setStatusFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [selectedUser, setSelectedUser] = useState<AdminUserDetails | null>(
    null
  );
  const [detailsLoading, setDetailsLoading] = useState(false);

  const [confirmation, setConfirmation] = useState<ConfirmationAction | null>(
    null
  );
  const [mutationLoading, setMutationLoading] = useState(false);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setPage(1);
      setSearch(searchInput.trim());
    }, 350);

    return () => window.clearTimeout(timeout);
  }, [searchInput]);

  const loadUsers = useCallback(
    async (showRefresh = false) => {
      if (showRefresh) setRefreshing(true);
      else setLoading(true);

      setError("");

      try {
        const result = await getAdminUsers({
          page,
          limit: 10,
          search,
          role: roleFilter,
          status: statusFilter,
        });

        setUsers(result.data);
        setTotalPages(Math.max(1, result.pagination.totalPages));
        setTotalUsers(result.pagination.total);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Unable to load users.";

        setError(message);
        if (showRefresh) toast.error(message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, search, roleFilter, statusFilter]
  );

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError("");

      try {
        const result = await getAdminUsers({
          page,
          limit: 10,
          search,
          role: roleFilter,
          status: statusFilter,
        });

        if (cancelled) return;

        setUsers(result.data);
        setTotalPages(Math.max(1, result.pagination.totalPages));
        setTotalUsers(result.pagination.total);
      } catch (err) {
        if (cancelled) return;

        setError(err instanceof Error ? err.message : "Unable to load users.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [page, search, roleFilter, statusFilter]);

  const handleRefresh = () => {
    void loadUsers(true);
  };

  const openDetails = async (userId: string) => {
    setDetailsLoading(true);
    setSelectedUser(null);

    try {
      const result = await getAdminUserDetails(userId);
      setSelectedUser(result.data);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to load user details."
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleConfirmMutation = async () => {
    if (!confirmation) return;

    setMutationLoading(true);

    try {
      if (confirmation.type === "status") {
        await updateAdminUserStatus(confirmation.user._id, confirmation.value);

        toast.success(
          confirmation.value === "suspended"
            ? "User suspended successfully."
            : "User reactivated successfully."
        );
      } else {
        await updateAdminUserRole(confirmation.user._id, confirmation.value);

        toast.success("User role updated successfully.");
      }

      setConfirmation(null);
      setSelectedUser(null);
      await loadUsers(true);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to update this user."
      );
    } finally {
      setMutationLoading(false);
    }
  };

  const startIndex = totalUsers === 0 ? 0 : (page - 1) * 10 + 1;
  const endIndex = Math.min(page * 10, totalUsers);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Users className="h-6 w-6 text-teal-600" />
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {initialRole === "operator"
                ? "Operator Management"
                : "User Management"}
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {initialRole === "operator"
              ? "Manage approved operator accounts and their access to CuraNova."
              : "Manage CuraNova accounts, roles, and account access."}
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing || loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw
            className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
          />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                {initialRole === "operator" ? "Total Operators" : "Total Users"}
              </p>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {loading ? "—" : totalUsers.toLocaleString()}
              </p>
            </div>
            <div className="rounded-xl bg-teal-50 p-3 text-teal-700">
              <Users className="h-6 w-6" />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                {initialRole === "operator"
                  ? "Operators on This Page"
                  : "Users on This Page"}
              </p>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {loading ? "—" : users.length}
              </p>
            </div>
            <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
              <UserRound className="h-6 w-6" />
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_180px_180px]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search name, email, or phone..."
              className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            />
          </div>

          <select
            value={roleFilter}
            disabled={initialRole !== "all"}
            onChange={(event) => {
              setPage(1);
              setRoleFilter(event.target.value);
            }}
            className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
          >
            <option value="all">All roles</option>
            <option value="patient">Patients</option>
            <option value="doctor">Doctors</option>
            <option value="operator">Operators</option>
            <option value="admin">Admins</option>
          </select>

          <select
            value={statusFilter}
            onChange={(event) => {
              setPage(1);
              setStatusFilter(event.target.value);
            }}
            className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {error ? (
          <div className="flex flex-col items-center px-5 py-14 text-center">
            <AlertTriangle className="h-9 w-9 text-red-500" />
            <h3 className="mt-3 font-semibold text-slate-900">
              Unable to load users
            </h3>
            <p className="mt-1 max-w-md text-sm text-slate-500">{error}</p>
            <button
              type="button"
              onClick={handleRefresh}
              className="mt-4 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
            >
              Try again
            </button>
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center gap-3 py-16 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-teal-600" />
            Loading users...
          </div>
        ) : users.length === 0 ? (
          <div className="flex flex-col items-center px-5 py-16 text-center">
            <Users className="h-10 w-10 text-slate-300" />
            <h3 className="mt-3 font-semibold text-slate-900">
              No users found
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Try changing your search or filters.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full min-w-[850px] text-left">
                <thead className="bg-slate-50">
                  <tr className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <th className="px-5 py-4">User</th>
                    <th className="px-5 py-4">Role</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Joined</th>
                    <th className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((user) => (
                    <tr key={user._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <UserAvatar user={user} />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-900">
                              {user.name}
                            </p>
                            <p className="truncate text-xs text-slate-500">
                              {user.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <RoleBadge role={user.role} />
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={user.status} />
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-500">
                        {formatDate(user.createdAt)}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => void openDetails(user._id)}
                            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Manage
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-slate-100 lg:hidden">
              {users.map((user) => (
                <div key={user._id} className="space-y-3 p-4">
                  <div className="flex items-center gap-3">
                    <UserAvatar user={user} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {user.name}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {user.email}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void openDetails(user._id)}
                      className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                      aria-label={`Manage ${user.name}`}
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pl-[52px]">
                    <RoleBadge role={user.role} />
                    <StatusBadge status={user.status} />
                  </div>
                  <p className="pl-[52px] text-xs text-slate-500">
                    Joined {formatDate(user.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          </>
        )}

        {!loading && !error && users.length > 0 && (
          <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <p className="text-xs text-slate-500">
              Showing {startIndex}–{endIndex} of {totalUsers} users
            </p>

            <div className="flex items-center justify-between gap-2 sm:justify-end">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page <= 1}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>
              <span className="px-2 text-xs font-medium text-slate-600">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                onClick={() =>
                  setPage((current) => Math.min(totalPages, current + 1))
                }
                disabled={page >= totalPages}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {detailsLoading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <div className="flex items-center gap-3 rounded-2xl bg-white px-6 py-5 text-sm text-slate-600 shadow-xl">
            <Loader2 className="h-5 w-5 animate-spin text-teal-600" />
            Loading user details...
          </div>
        </div>
      )}

      {selectedUser && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedUser(null);
            }
          }}
        >
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="font-bold text-slate-900">User Details</h2>
                <p className="text-xs text-slate-500">
                  Review and manage this account
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                aria-label="Close user details"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-6 p-5">
              <div className="flex items-center gap-4">
                <UserAvatar user={selectedUser} size="large" />
                <div className="min-w-0">
                  <h3 className="truncate text-lg font-bold text-slate-900">
                    {selectedUser.name}
                  </h3>
                  <p className="truncate text-sm text-slate-500">
                    {selectedUser.email}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <RoleBadge role={selectedUser.role} />
                    <StatusBadge status={selectedUser.status} />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-4">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                    <Mail className="h-4 w-4" />
                    Email
                  </div>
                  <p className="mt-2 break-all text-sm font-medium text-slate-800">
                    {selectedUser.email}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                    <Phone className="h-4 w-4" />
                    Phone
                  </div>
                  <p className="mt-2 text-sm font-medium text-slate-800">
                    {selectedUser.phoneNumber || "Not provided"}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                    <CalendarDays className="h-4 w-4" />
                    Joined
                  </div>
                  <p className="mt-2 text-sm font-medium text-slate-800">
                    {formatDate(selectedUser.createdAt)}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                    <ShieldCheck className="h-4 w-4" />
                    Account role
                  </div>
                  <p className="mt-2 text-sm font-medium text-slate-800">
                    {roleLabels[selectedUser.role]}
                  </p>
                </div>
              </div>

              {selectedUser.bio && (
                <div>
                  <h4 className="text-sm font-semibold text-slate-800">Bio</h4>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                    {selectedUser.bio}
                  </p>
                </div>
              )}

              <div className="space-y-3 border-t border-slate-100 pt-5">
                <h4 className="text-sm font-bold text-slate-900">
                  Account Actions
                </h4>

                {selectedUser.role !== "admin" && (
                  <div>
                    <label
                      htmlFor="admin-user-role"
                      className="mb-2 block text-xs font-medium text-slate-500"
                    >
                      Change role
                    </label>
                    <select
                      id="admin-user-role"
                      value={selectedUser.role}
                      onChange={(event) => {
                        const value = event.target.value as Exclude<
                          AdminUserRole,
                          "admin"
                        >;

                        if (value !== selectedUser.role) {
                          setConfirmation({
                            type: "role",
                            user: selectedUser,
                            value,
                          });
                        }
                      }}
                      className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                    >
                      <option value="patient">Patient</option>
                      <option value="doctor">Doctor</option>
                      <option value="operator">Operator</option>
                    </select>
                    <p className="mt-1.5 text-xs text-slate-400">
                      Doctor and Operator roles require an approved application.
                    </p>
                  </div>
                )}

                {selectedUser.status === "active" ? (
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmation({
                        type: "status",
                        user: selectedUser,
                        value: "suspended",
                      })
                    }
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                  >
                    <Ban className="h-4 w-4" />
                    Suspend account
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmation({
                        type: "status",
                        user: selectedUser,
                        value: "active",
                      })
                    }
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Reactivate account
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {confirmation && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
              {confirmation.type === "status" ? (
                <ShieldAlert className="h-6 w-6" />
              ) : (
                <ShieldCheck className="h-6 w-6" />
              )}
            </div>

            <h3 className="mt-4 text-center text-lg font-bold text-slate-900">
              Confirm account change
            </h3>

            <p className="mt-2 text-center text-sm leading-6 text-slate-500">
              {confirmation.type === "status"
                ? `Are you sure you want to ${
                    confirmation.value === "suspended"
                      ? "suspend"
                      : "reactivate"
                  } ${confirmation.user.name}'s account?`
                : `Are you sure you want to change ${
                    confirmation.user.name
                  }'s role to ${roleLabels[confirmation.value]}?`}
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={mutationLoading}
                onClick={() => setConfirmation(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={mutationLoading}
                onClick={() => void handleConfirmMutation()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
              >
                {mutationLoading && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
