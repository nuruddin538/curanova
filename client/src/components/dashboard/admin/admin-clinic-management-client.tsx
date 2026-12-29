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
  ShieldCheck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  createAdminClinic,
  getAdminClinics,
  updateAdminClinic,
  type AdminClinic,
  type ClinicPayload,
} from "@/lib/api/admin-clinics";

type VerificationFilter = "all" | "pending" | "approved" | "rejected";
type ActiveFilter = "all" | "active" | "inactive";

const EMPTY_FORM: ClinicPayload = {
  name: "",
  description: "",
  address: {
    street: "",
    area: "",
    city: "",
    district: "",
    postalCode: "",
    country: "Bangladesh",
  },
  contact: { phone: "", email: "", website: "" },
};
const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10";

export default function AdminClinicManagementClient() {
  const [clinics, setClinics] = useState<AdminClinic[]>([]);
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>("all");
  const [verificationFilter, setVerificationFilter] =
    useState<VerificationFilter>("all");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminClinic | null>(null);
  const [form, setForm] = useState<ClinicPayload>(EMPTY_FORM);
  const [rejectTarget, setRejectTarget] = useState<AdminClinic | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  const loadClinics = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getAdminClinics({
        page,
        limit: 10,
        search,
        status: activeFilter,
        verification: verificationFilter,
      });
      setClinics(result.data);
      setTotal(result.pagination.total);
      setTotalPages(Math.max(1, result.pagination.totalPages));
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to load clinics."
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, activeFilter, verificationFilter]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const result = await getAdminClinics({
          page,
          limit: 10,
          search,
          status: activeFilter,
          verification: verificationFilter,
        });
        if (cancelled) return;
        setClinics(result.data);
        setTotal(result.pagination.total);
        setTotalPages(Math.max(1, result.pagination.totalPages));
      } catch (error) {
        if (!cancelled)
          toast.error(
            error instanceof Error ? error.message : "Unable to load clinics."
          );
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [page, search, activeFilter, verificationFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };
  const openEdit = (clinic: AdminClinic) => {
    setEditing(clinic);
    setForm({
      name: clinic.name,
      description: clinic.description,
      address: {
        street: clinic.address.street,
        area: clinic.address.area ?? "",
        city: clinic.address.city,
        district: clinic.address.district,
        postalCode: clinic.address.postalCode ?? "",
        country: clinic.address.country || "Bangladesh",
      },
      contact: {
        phone: clinic.contact.phone,
        email: clinic.contact.email ?? "",
        website: clinic.contact.website ?? "",
      },
    });
    setModalOpen(true);
  };
  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditing(null);
    setForm(EMPTY_FORM);
  };

  const submitForm = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (
      !form.name.trim() ||
      !form.description.trim() ||
      !form.address.street.trim() ||
      !form.address.city.trim() ||
      !form.address.district.trim() ||
      !form.contact.phone.trim()
    ) {
      toast.error("Complete the required clinic details.");
      return;
    }
    setSaving(true);
    try {
      const payload: ClinicPayload = {
        name: form.name.trim(),
        description: form.description.trim(),
        address: {
          street: form.address.street.trim(),
          ...(form.address.area?.trim()
            ? { area: form.address.area.trim() }
            : {}),
          city: form.address.city.trim(),
          district: form.address.district.trim(),
          ...(form.address.postalCode?.trim()
            ? { postalCode: form.address.postalCode.trim() }
            : {}),
          country: form.address.country.trim() || "Bangladesh",
        },
        contact: {
          phone: form.contact.phone.trim(),
          ...(form.contact.email?.trim()
            ? { email: form.contact.email.trim() }
            : {}),
          ...(form.contact.website?.trim()
            ? { website: form.contact.website.trim() }
            : {}),
        },
      };
      if (editing) {
        await updateAdminClinic(editing._id, payload);
        toast.success("Clinic updated successfully.");
      } else {
        await createAdminClinic(payload);
        toast.success("Clinic added and approved successfully.");
      }
      closeModal();
      await loadClinics();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to save clinic."
      );
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (
    clinic: AdminClinic,
    payload: {
      isActive?: boolean;
      verificationStatus?: AdminClinic["verificationStatus"];
      rejectionReason?: string;
    },
    successMessage: string
  ) => {
    try {
      await updateAdminClinic(clinic._id, payload);
      toast.success(successMessage);
      await loadClinics();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to update clinic."
      );
    }
  };

  const submitRejection = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!rejectTarget || !rejectionReason.trim()) {
      toast.error("Enter a rejection reason.");
      return;
    }
    setSaving(true);
    try {
      await updateAdminClinic(rejectTarget._id, {
        verificationStatus: "rejected",
        rejectionReason: rejectionReason.trim(),
      });
      toast.success("Clinic application rejected.");
      setRejectTarget(null);
      setRejectionReason("");
      await loadClinics();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to reject clinic."
      );
    } finally {
      setSaving(false);
    }
  };

  const statusBadge = (status: AdminClinic["verificationStatus"]) => {
    const styles =
      status === "approved"
        ? "bg-emerald-100 text-emerald-700"
        : status === "rejected"
        ? "bg-rose-100 text-rose-700"
        : "bg-amber-100 text-amber-700";
    return (
      <span
        className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${styles}`}
      >
        {status}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Clinic Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Add clinics, review registrations, manage clinic details and
            availability.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#08796D] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#06685E]"
        >
          <Plus size={18} />
          Add Clinic
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Clinics in current results</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{total}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Approved on this page</p>
          <p className="mt-2 text-3xl font-bold text-emerald-600">
            {
              clinics.filter((item) => item.verificationStatus === "approved")
                .length
            }
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Pending on this page</p>
          <p className="mt-2 text-3xl font-bold text-amber-600">
            {
              clinics.filter((item) => item.verificationStatus === "pending")
                .length
            }
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 lg:flex-row">
        <div className="relative min-w-0 flex-1">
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
            placeholder="Search clinic name, city or district..."
            className={`${inputClass} pl-10`}
          />
        </div>
        <select
          value={verificationFilter}
          onChange={(event) => {
            setVerificationFilter(event.target.value as VerificationFilter);
            setPage(1);
          }}
          className={inputClass + " lg:w-44"}
        >
          <option value="all">All verification</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
        <select
          value={activeFilter}
          onChange={(event) => {
            setActiveFilter(event.target.value as ActiveFilter);
            setPage(1);
          }}
          className={inputClass + " lg:w-36"}
        >
          <option value="all">All activity</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {loading ? (
          <div className="flex min-h-64 items-center justify-center">
            <Loader2 className="animate-spin text-teal-700" size={28} />
          </div>
        ) : clinics.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
            <Building2 size={38} className="text-slate-400" />
            <h3 className="mt-3 font-semibold text-slate-900">
              No clinics found
            </h3>
            <p className="mt-1 max-w-md text-sm text-slate-500">
              There are no clinics matching these filters. Add a clinic or
              review an operator registration.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Clinic</th>
                    <th className="px-5 py-4">Location</th>
                    <th className="px-5 py-4">Contact</th>
                    <th className="px-5 py-4">Verification</th>
                    <th className="px-5 py-4">Activity</th>
                    <th className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {clinics.map((clinic) => (
                    <tr key={clinic._id}>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                            <Building2 size={19} />
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900">
                              {clinic.name}
                            </p>
                            <p className="max-w-[220px] truncate text-xs text-slate-500">
                              {clinic.slug}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {[clinic.address.city, clinic.address.district]
                          .filter(Boolean)
                          .join(", ")}
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {clinic.contact.phone}
                        <p className="text-xs text-slate-400">
                          {clinic.contact.email || "No email"}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        {statusBadge(clinic.verificationStatus)}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                            clinic.isActive
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {clinic.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            title="Edit clinic"
                            onClick={() => openEdit(clinic)}
                            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-teal-700"
                          >
                            <Edit3 size={17} />
                          </button>
                          {clinic.verificationStatus !== "approved" && (
                            <button
                              type="button"
                              title="Approve clinic"
                              onClick={() =>
                                void updateStatus(
                                  clinic,
                                  { verificationStatus: "approved" },
                                  "Clinic approved successfully."
                                )
                              }
                              className="rounded-lg p-2 text-emerald-600 hover:bg-emerald-50"
                            >
                              <Check size={17} />
                            </button>
                          )}
                          {clinic.verificationStatus !== "rejected" &&
                            clinic.verificationStatus !== "approved" && (
                              <button
                                type="button"
                                title="Reject clinic"
                                onClick={() => {
                                  setRejectTarget(clinic);
                                  setRejectionReason("");
                                }}
                                className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                              >
                                <X size={17} />
                              </button>
                            )}
                          <button
                            type="button"
                            title={
                              clinic.isActive
                                ? "Deactivate clinic"
                                : "Activate clinic"
                            }
                            onClick={() =>
                              void updateStatus(
                                clinic,
                                { isActive: !clinic.isActive },
                                clinic.isActive
                                  ? "Clinic deactivated."
                                  : "Clinic activated."
                              )
                            }
                            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                          >
                            <ShieldCheck size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="divide-y divide-slate-100 md:hidden">
              {clinics.map((clinic) => (
                <article key={clinic._id} className="space-y-3 p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                      <Building2 size={19} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-slate-900">
                        {clinic.name}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        {[clinic.address.city, clinic.address.district]
                          .filter(Boolean)
                          .join(", ")}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {clinic.contact.phone}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {statusBadge(clinic.verificationStatus)}
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                            clinic.isActive
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {clinic.isActive ? "Active" : "Inactive"}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(clinic)}
                      className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold"
                    >
                      Edit
                    </button>
                    {clinic.verificationStatus !== "approved" && (
                      <button
                        type="button"
                        onClick={() =>
                          void updateStatus(
                            clinic,
                            { verificationStatus: "approved" },
                            "Clinic approved successfully."
                          )
                        }
                        className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700"
                      >
                        Approve
                      </button>
                    )}
                    {clinic.verificationStatus === "pending" && (
                      <button
                        type="button"
                        onClick={() => {
                          setRejectTarget(clinic);
                          setRejectionReason("");
                        }}
                        className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700"
                      >
                        Reject
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        void updateStatus(
                          clinic,
                          { isActive: !clinic.isActive },
                          clinic.isActive
                            ? "Clinic deactivated."
                            : "Clinic activated."
                        )
                      }
                      className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold"
                    >
                      {clinic.isActive ? "Deactivate" : "Activate"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
        <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            {total} clinic(s) · Page {page} of {totalPages}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => current - 1)}
              className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"
              aria-label="Previous page"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((current) => current + 1)}
              className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"
              aria-label="Next page"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 sm:p-6">
          <form
            onSubmit={submitForm}
            className="my-auto max-h-[94dvh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-7"
          >
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {editing ? "Edit Clinic" : "Add New Clinic"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Admin-created clinics are approved when saved.
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="sm:col-span-2">
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Clinic name *
                </span>
                <input
                  className={inputClass}
                  value={form.name}
                  onChange={(e) =>
                    setForm((v) => ({ ...v, name: e.target.value }))
                  }
                  maxLength={150}
                  required
                />
              </label>
              <label className="sm:col-span-2">
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Description *
                </span>
                <textarea
                  className={inputClass}
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm((v) => ({ ...v, description: e.target.value }))
                  }
                  maxLength={1000}
                  required
                />
              </label>
              <label className="sm:col-span-2">
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Street address *
                </span>
                <input
                  className={inputClass}
                  value={form.address.street}
                  onChange={(e) =>
                    setForm((v) => ({
                      ...v,
                      address: { ...v.address, street: e.target.value },
                    }))
                  }
                  required
                />
              </label>
              <label>
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Area
                </span>
                <input
                  className={inputClass}
                  value={form.address.area}
                  onChange={(e) =>
                    setForm((v) => ({
                      ...v,
                      address: { ...v.address, area: e.target.value },
                    }))
                  }
                />
              </label>
              <label>
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                  City *
                </span>
                <input
                  className={inputClass}
                  value={form.address.city}
                  onChange={(e) =>
                    setForm((v) => ({
                      ...v,
                      address: { ...v.address, city: e.target.value },
                    }))
                  }
                  required
                />
              </label>
              <label>
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                  District *
                </span>
                <input
                  className={inputClass}
                  value={form.address.district}
                  onChange={(e) =>
                    setForm((v) => ({
                      ...v,
                      address: { ...v.address, district: e.target.value },
                    }))
                  }
                  required
                />
              </label>
              <label>
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Postal code
                </span>
                <input
                  className={inputClass}
                  value={form.address.postalCode}
                  onChange={(e) =>
                    setForm((v) => ({
                      ...v,
                      address: { ...v.address, postalCode: e.target.value },
                    }))
                  }
                />
              </label>
              <label>
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Country
                </span>
                <input
                  className={inputClass}
                  value={form.address.country}
                  onChange={(e) =>
                    setForm((v) => ({
                      ...v,
                      address: { ...v.address, country: e.target.value },
                    }))
                  }
                />
              </label>
              <label>
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Contact phone *
                </span>
                <input
                  className={inputClass}
                  type="tel"
                  value={form.contact.phone}
                  onChange={(e) =>
                    setForm((v) => ({
                      ...v,
                      contact: { ...v.contact, phone: e.target.value },
                    }))
                  }
                  required
                />
              </label>
              <label>
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Contact email
                </span>
                <input
                  className={inputClass}
                  type="email"
                  value={form.contact.email}
                  onChange={(e) =>
                    setForm((v) => ({
                      ...v,
                      contact: { ...v.contact, email: e.target.value },
                    }))
                  }
                />
              </label>
              <label className="sm:col-span-2">
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Website URL
                </span>
                <input
                  className={inputClass}
                  type="url"
                  placeholder="https://example.com"
                  value={form.contact.website}
                  onChange={(e) =>
                    setForm((v) => ({
                      ...v,
                      contact: { ...v.contact, website: e.target.value },
                    }))
                  }
                />
              </label>
            </div>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#08796D] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
              >
                {saving && <Loader2 size={16} className="animate-spin" />}
                {editing ? "Save Changes" : "Add Clinic"}
              </button>
            </div>
          </form>
        </div>
      )}

      {rejectTarget && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/50 p-3">
          <form
            onSubmit={submitRejection}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
          >
            <h2 className="text-lg font-bold text-slate-900">
              Reject clinic registration
            </h2>
            <p className="mt-1 text-sm text-slate-500">{rejectTarget.name}</p>
            <label className="mt-4 block">
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                Reason *
              </span>
              <textarea
                className={inputClass}
                rows={4}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                maxLength={1000}
                required
              />
            </label>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                disabled={saving}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
              >
                {saving ? "Submitting..." : "Reject Clinic"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
