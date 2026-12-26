"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ChevronDown,
  Clock3,
  Eye,
  FileSearch,
  Filter,
  RefreshCw,
  Search,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "sonner";

import {
  getAdminAuditLogDetails,
  getAdminAuditLogs,
  type AdminAuditLog,
  type AdminAuditLogPagination,
} from "@/lib/api/admin-audit-logs";

const INITIAL_PAGINATION: AdminAuditLogPagination = {
  page: 1,
  limit: 15,
  total: 0,
  totalPages: 0,
  hasNextPage: false,
  hasPreviousPage: false,
};

const formatDate = (value: string) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Unknown date";

  return new Intl.DateTimeFormat("en-BD", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
};

const formatAction = (action: string) =>
  action
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());

const formatEntity = (entity: string) =>
  entity.charAt(0).toUpperCase() + entity.slice(1);

const formatSnapshot = (value: unknown) => {
  if (value === undefined || value === null) return "No snapshot available";

  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
};

function SnapshotPanel({ title, value }: { title: string; value: unknown }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/60">
      <h4 className="mb-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
        {title}
      </h4>

      <pre className="max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-white p-3 text-xs leading-6 text-slate-700 dark:bg-slate-950 dark:text-slate-300">
        {formatSnapshot(value)}
      </pre>
    </div>
  );
}

export default function AdminAuditLogManagementClient() {
  const [logs, setLogs] = useState<AdminAuditLog[]>([]);
  const [pagination, setPagination] =
    useState<AdminAuditLogPagination>(INITIAL_PAGINATION);

  const [actions, setActions] = useState<string[]>([]);
  const [entityTypes, setEntityTypes] = useState<string[]>([]);

  const [search, setSearch] = useState("");
  const [action, setAction] = useState("");
  const [entityType, setEntityType] = useState("");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [selectedLog, setSelectedLog] = useState<AdminAuditLog | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const loadLogs = useCallback(
    async (page = 1, showRefresh = false) => {
      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const response = await getAdminAuditLogs({
          page,
          limit: 15,
          search: search.trim(),
          action,
          entityType,
        });

        setLogs(response.data.logs);
        setPagination(response.data.pagination);
        setActions(response.data.filters.actions);
        setEntityTypes(response.data.filters.entityTypes);
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Failed to load audit logs."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [search, action, entityType]
  );

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void loadLogs(1);
    }, 350);

    return () => window.clearTimeout(timeout);
  }, [loadLogs]);

  const handleViewDetails = async (logId: string) => {
    setDetailsLoading(true);

    try {
      const response = await getAdminAuditLogDetails(logId);
      setSelectedLog(response.data.log);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to retrieve audit log details."
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  const clearFilters = () => {
    setSearch("");
    setAction("");
    setEntityType("");
  };

  const hasFilters = Boolean(search || action || entityType);

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex size-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
              <ShieldCheck className="size-5" />
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Audit Logs
              </h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Monitor administrative activities and system changes.
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadLogs(pagination.page, true)}
          disabled={loading || refreshing}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <RefreshCw className={`size-4 ${refreshing ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Matching audit records
              </p>
              <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
                {pagination.total.toLocaleString()}
              </p>
            </div>
            <div className="flex size-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
              <Activity className="size-5" />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Available action types
              </p>
              <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
                {actions.length}
              </p>
            </div>
            <div className="flex size-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-300">
              <FileSearch className="size-5" />
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <div className="mb-4 flex items-center gap-2">
          <Filter className="size-4 text-slate-500" />
          <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            Search and filters
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search actor, action or entity..."
              className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:ring-indigo-950"
            />
          </div>

          <div className="relative">
            <select
              value={action}
              onChange={(event) => setAction(event.target.value)}
              className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white px-3 pr-9 text-sm outline-none transition focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              <option value="">All actions</option>
              {actions.map((item) => (
                <option key={item} value={item}>
                  {formatAction(item)}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          </div>

          <div className="relative">
            <select
              value={entityType}
              onChange={(event) => setEntityType(event.target.value)}
              className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white px-3 pr-9 text-sm outline-none transition focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              <option value="">All entity types</option>
              {entityTypes.map((item) => (
                <option key={item} value={item}>
                  {formatEntity(item)}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          </div>
        </div>

        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
          >
            <X className="size-3.5" />
            Clear filters
          </button>
        )}
      </div>

      {/* Audit log table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <h2 className="font-semibold text-slate-900 dark:text-white">
              Activity history
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Newest records appear first.
            </p>
          </div>

          <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {pagination.total.toLocaleString()} records
          </span>
        </div>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <RefreshCw className="size-4 animate-spin" />
              Loading audit logs...
            </div>
          </div>
        ) : logs.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-5 text-center">
            <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800">
              <FileSearch className="size-6" />
            </div>
            <h3 className="font-semibold text-slate-800 dark:text-slate-200">
              No audit records found
            </h3>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              There are no records matching your current search or filters.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full min-w-[850px] text-left">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500 dark:bg-slate-950/60 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Administrator</th>
                    <th className="px-5 py-3 font-semibold">Action</th>
                    <th className="px-5 py-3 font-semibold">Entity</th>
                    <th className="px-5 py-3 font-semibold">Date and time</th>
                    <th className="px-5 py-3 text-right font-semibold">
                      Details
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {logs.map((log) => (
                    <tr
                      key={log._id}
                      className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
                            <UserRound className="size-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                              {log.actorName || "Unknown administrator"}
                            </p>
                            <p className="truncate text-xs text-slate-500">
                              {log.actorEmail || log.actorId}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <span className="inline-flex rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                          {formatAction(log.action)}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                          {log.entityName || "Unnamed entity"}
                        </p>
                        <p className="mt-0.5 text-xs capitalize text-slate-500">
                          {log.entityType}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                          <Clock3 className="size-4 text-slate-400" />
                          {formatDate(log.createdAt)}
                        </div>
                      </td>

                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => void handleViewDetails(log._id)}
                          disabled={detailsLoading}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-indigo-950 dark:hover:text-indigo-300"
                        >
                          <Eye className="size-3.5" />
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile and tablet cards */}
            <div className="divide-y divide-slate-100 dark:divide-slate-800 lg:hidden">
              {logs.map((log) => (
                <div key={log._id} className="space-y-3 p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
                        <UserRound className="size-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-200">
                          {log.actorName || "Unknown administrator"}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {log.actorEmail || log.actorId}
                        </p>
                      </div>
                    </div>

                    <span className="shrink-0 rounded-lg bg-indigo-50 px-2 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                      {formatAction(log.action)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Activity className="size-3.5" />
                      {log.entityName || formatEntity(log.entityType)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays className="size-3.5" />
                      {formatDate(log.createdAt)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleViewDetails(log._id)}
                    disabled={detailsLoading}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700 disabled:opacity-50 dark:text-indigo-400"
                  >
                    <Eye className="size-4" />
                    View details
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Pagination */}
        {!loading && pagination.totalPages > 1 && (
          <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Page {pagination.page} of {pagination.totalPages}
              {" · "}
              {pagination.total.toLocaleString()} records
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!pagination.hasPreviousPage}
                onClick={() => void loadLogs(pagination.page - 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <ArrowLeft className="size-4" />
                Previous
              </button>

              <button
                type="button"
                disabled={!pagination.hasNextPage}
                onClick={() => void loadLogs(pagination.page + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Next
                <ArrowRight className="size-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Details modal */}
      {selectedLog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedLog(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="audit-log-title"
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl dark:bg-slate-900"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900">
              <div>
                <h2
                  id="audit-log-title"
                  className="font-semibold text-slate-900 dark:text-white"
                >
                  Audit log details
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Complete record of this administrative activity.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                aria-label="Close details"
                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="space-y-5 p-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                  <p className="text-xs text-slate-500">Action</p>
                  <p className="mt-1 font-semibold text-indigo-700 dark:text-indigo-300">
                    {formatAction(selectedLog.action)}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                  <p className="text-xs text-slate-500">Entity type</p>
                  <p className="mt-1 font-semibold capitalize text-slate-800 dark:text-slate-200">
                    {selectedLog.entityType}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                  <p className="text-xs text-slate-500">Administrator</p>
                  <p className="mt-1 font-semibold text-slate-800 dark:text-slate-200">
                    {selectedLog.actorName || "Unknown"}
                  </p>
                  <p className="mt-1 break-all text-xs text-slate-500">
                    {selectedLog.actorEmail || selectedLog.actorId}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                  <p className="text-xs text-slate-500">Date and time</p>
                  <p className="mt-1 font-semibold text-slate-800 dark:text-slate-200">
                    {formatDate(selectedLog.createdAt)}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <p className="text-xs text-slate-500">Entity</p>
                <p className="mt-1 font-semibold text-slate-800 dark:text-slate-200">
                  {selectedLog.entityName || "Unnamed entity"}
                </p>
                <p className="mt-1 break-all text-xs text-slate-500">
                  ID: {String(selectedLog.entityId || "Not available")}
                </p>
              </div>

              {selectedLog.reason && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/30">
                  <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                    Reason
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-amber-900 dark:text-amber-200">
                    {selectedLog.reason}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <SnapshotPanel title="Before" value={selectedLog.before} />
                <SnapshotPanel title="After" value={selectedLog.after} />
              </div>

              <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500 dark:bg-slate-950">
                Audit record ID:{" "}
                <span className="break-all font-mono">{selectedLog._id}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
