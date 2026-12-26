"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";

import {
  createAdminDepartment,
  deleteAdminDepartment,
  getAdminDepartments,
  updateAdminDepartment,
  type AdminDepartment,
  type DepartmentPayload,
} from "@/lib/api/admin-departments";

type StatusFilter = "all" | "active" | "inactive";

const EMPTY_FORM: DepartmentPayload = {
  name: "",
  description: "",
  icon: "",
  image: "",
  sortOrder: 0,
};

export default function AdminDepartmentManagementClient() {
  const [departments, setDepartments] = useState<AdminDepartment[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminDepartment | null>(null);
  const [form, setForm] = useState<DepartmentPayload>(EMPTY_FORM);

  const [deleteTarget, setDeleteTarget] = useState<AdminDepartment | null>(
    null
  );

  const loadDepartments = useCallback(async () => {
    setLoading(true);

    try {
      const result = await getAdminDepartments({
        page,
        limit: 10,
        search,
        status,
      });

      setDepartments(result.data);
      setTotal(result.pagination.total);
      setTotalPages(Math.max(1, result.pagination.totalPages));
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to load departments."
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const result = await getAdminDepartments({
          page,
          limit: 10,
          search,
          status,
        });

        if (cancelled) return;

        setDepartments(result.data);
        setTotal(result.pagination.total);
        setTotalPages(Math.max(1, result.pagination.totalPages));
      } catch (error) {
        if (!cancelled) {
          toast.error(
            error instanceof Error
              ? error.message
              : "Unable to load departments."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [page, search, status]);

  const openCreateModal = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (department: AdminDepartment) => {
    setEditing(department);

    setForm({
      name: department.name,
      description: department.description,
      icon: department.icon ?? "",
      image: department.image ?? "",
      sortOrder: department.sortOrder,
    });

    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    setEditing(null);
    setForm(EMPTY_FORM);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!form.name.trim() || !form.description.trim()) {
      toast.error("Department name and description are required.");
      return;
    }

    setSaving(true);

    try {
      const payload: DepartmentPayload = {
        name: form.name.trim(),
        description: form.description.trim(),
        sortOrder: Number(form.sortOrder),
        ...(form.icon?.trim() ? { icon: form.icon.trim() } : {}),
        ...(form.image?.trim() ? { image: form.image.trim() } : {}),
      };

      if (editing) {
        await updateAdminDepartment(editing._id, payload);
        toast.success("Department updated successfully.");
      } else {
        await createAdminDepartment(payload);
        toast.success("Department created successfully.");
      }

      closeModal();
      await loadDepartments();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to save department."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (department: AdminDepartment) => {
    try {
      await updateAdminDepartment(department._id, {
        isActive: !department.isActive,
      });

      toast.success(
        department.isActive
          ? "Department deactivated."
          : "Department activated."
      );

      await loadDepartments();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to update department status."
      );
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;

    try {
      await deleteAdminDepartment(deleteTarget._id);

      toast.success("Department deleted successfully.");
      setDeleteTarget(null);

      if (departments.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        await loadDepartments();
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to delete department."
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Departments
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage medical departments, specialties, and their availability.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
        >
          <Plus size={18} />
          Add Department
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm text-slate-500">Total departments</p>
          <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
            {total}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm text-slate-500">Active on this page</p>
          <p className="mt-2 text-3xl font-bold text-emerald-600">
            {departments.filter((item) => item.isActive).length}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm text-slate-500">Inactive on this page</p>
          <p className="mt-2 text-3xl font-bold text-amber-600">
            {departments.filter((item) => !item.isActive).length}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search departments..."
            className="w-full rounded-xl border border-slate-200 bg-transparent py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-primary dark:border-slate-700"
          />
        </div>

        <select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as StatusFilter);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        {loading ? (
          <div className="flex min-h-64 items-center justify-center">
            <Loader2 className="animate-spin text-primary" size={28} />
          </div>
        ) : departments.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
            <Building2 size={36} className="text-slate-400" />
            <h3 className="mt-3 font-semibold text-slate-900 dark:text-white">
              No departments found
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Try another search or create a new department.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800/70">
                  <tr>
                    <th className="px-5 py-4">Department</th>
                    <th className="px-5 py-4">Slug</th>
                    <th className="px-5 py-4">Sort order</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {departments.map((department) => (
                    <tr key={department._id}>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary/10 text-primary">
                            {department.image ? (
                              <img
                                src={department.image}
                                alt={department.name}
                                className="size-full object-cover"
                              />
                            ) : (
                              <Building2 size={19} />
                            )}
                          </div>

                          <div>
                            <p className="font-semibold text-slate-900 dark:text-white">
                              {department.name}
                            </p>
                            <p className="mt-0.5 max-w-xs truncate text-xs text-slate-500">
                              {department.description}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-slate-500">
                        {department.slug}
                      </td>

                      <td className="px-5 py-4 text-slate-600 dark:text-slate-300">
                        {department.sortOrder}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                            department.isActive
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
                              : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                          }`}
                        >
                          {department.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(department)}
                            aria-label={`Edit ${department.name}`}
                            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-primary dark:hover:bg-slate-800"
                          >
                            <Edit3 size={17} />
                          </button>

                          <button
                            type="button"
                            onClick={() => void handleToggleStatus(department)}
                            aria-label={`Toggle ${department.name} status`}
                            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-emerald-600 dark:hover:bg-slate-800"
                          >
                            <Check size={17} />
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeleteTarget(department)}
                            aria-label={`Delete ${department.name}`}
                            className="rounded-lg p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 md:hidden">
              {departments.map((department) => (
                <div key={department._id} className="space-y-3 p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary/10 text-primary">
                      {department.image ? (
                        <img
                          src={department.image}
                          alt={department.name}
                          className="size-full object-cover"
                        />
                      ) : (
                        <Building2 size={20} />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-slate-900 dark:text-white">
                          {department.name}
                        </h3>

                        <span
                          className={`rounded-full px-2 py-0.5 text-xs ${
                            department.isActive
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {department.isActive ? "Active" : "Inactive"}
                        </span>
                      </div>

                      <p className="mt-1 break-all text-xs text-slate-500">
                        {department.slug}
                      </p>

                      <p className="mt-2 text-sm text-slate-500">
                        {department.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500">
                      Sort order: {department.sortOrder}
                    </span>

                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(department)}
                        aria-label={`Edit ${department.name}`}
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-primary dark:hover:bg-slate-800"
                      >
                        <Edit3 size={17} />
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleToggleStatus(department)}
                        aria-label={`Toggle ${department.name} status`}
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-emerald-600 dark:hover:bg-slate-800"
                      >
                        <Check size={17} />
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeleteTarget(department)}
                        aria-label={`Delete ${department.name}`}
                        className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            {total} department(s) · Page {page} of {totalPages}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => current - 1)}
              className="rounded-lg border border-slate-200 p-2 disabled:opacity-40 dark:border-slate-700"
              aria-label="Previous page"
            >
              <ChevronLeft size={18} />
            </button>

            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((current) => current + 1)}
              className="rounded-lg border border-slate-200 p-2 disabled:opacity-40 dark:border-slate-700"
              aria-label="Next page"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-auto w-full max-w-xl rounded-2xl bg-white p-5 shadow-xl dark:bg-slate-900 sm:p-6">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {editing ? "Edit Department" : "Create Department"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Enter the department information below.
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                aria-label="Close dialog"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Department name *
                </label>
                <input
                  required
                  maxLength={100}
                  value={form.name}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                  placeholder="e.g. Cardiology"
                  className="w-full rounded-xl border border-slate-200 bg-transparent px-4 py-3 text-sm outline-none focus:border-primary dark:border-slate-700"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Description *
                </label>
                <textarea
                  required
                  maxLength={500}
                  rows={3}
                  value={form.description}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  placeholder="Describe this medical department..."
                  className="w-full resize-y rounded-xl border border-slate-200 bg-transparent px-4 py-3 text-sm outline-none focus:border-primary dark:border-slate-700"
                />
                <p className="mt-1 text-right text-xs text-slate-400">
                  {form.description.length}/500
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium">
                    Icon name
                  </label>
                  <input
                    maxLength={100}
                    value={form.icon ?? ""}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        icon: event.target.value,
                      }))
                    }
                    placeholder="e.g. heart-pulse"
                    className="w-full rounded-xl border border-slate-200 bg-transparent px-4 py-3 text-sm outline-none focus:border-primary dark:border-slate-700"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium">
                    Sort order
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={form.sortOrder}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        sortOrder: Number(event.target.value),
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-transparent px-4 py-3 text-sm outline-none focus:border-primary dark:border-slate-700"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Image URL
                </label>
                <input
                  type="url"
                  value={form.image ?? ""}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      image: event.target.value,
                    }))
                  }
                  placeholder="https://example.com/department.jpg"
                  className="w-full rounded-xl border border-slate-200 bg-transparent px-4 py-3 text-sm outline-none focus:border-primary dark:border-slate-700"
                />
              </div>

              <div className="flex flex-col-reverse gap-2 pt-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold dark:border-slate-700"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 size={17} className="animate-spin" />
                  ) : (
                    <Check size={17} />
                  )}
                  {editing ? "Save changes" : "Create department"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900">
            <div className="flex size-11 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-500/10">
              <Trash2 size={20} />
            </div>

            <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
              Delete department?
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Are you sure you want to delete{" "}
              <strong>{deleteTarget.name}</strong>? This action cannot be
              undone. Departments assigned to doctors cannot be deleted.
            </p>

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold dark:border-slate-700"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => void handleDelete()}
                className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
              >
                Delete department
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
