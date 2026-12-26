"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import {
  getAdminSettings,
  updateAdminSettings,
  type AdminPlatformSettings,
  type AdminPlatformSettingsPayload,
} from "@/lib/api/admin-settings";

const DEFAULT_SETTINGS: AdminPlatformSettingsPayload = {
  platformName: "CuraNova",
  supportEmail: "support@curanova.com",
  supportPhone: "",
  supportAddress: "",
  supportHours: "",
  healthDisclaimer:
    "CuraNova provides general health information and does not replace professional medical advice, diagnosis, or treatment. In an emergency, contact your local emergency service.",
  bookingPolicy:
    "Appointments are subject to doctor availability. Patients should arrive on time and contact support if they need to cancel or reschedule.",
};

function createPayload(
  settings: AdminPlatformSettings
): AdminPlatformSettingsPayload {
  return {
    platformName: settings.platformName,
    supportEmail: settings.supportEmail,
    supportPhone: settings.supportPhone,
    supportAddress: settings.supportAddress,
    supportHours: settings.supportHours,
    healthDisclaimer: settings.healthDisclaimer,
    bookingPolicy: settings.bookingPolicy,
  };
}

export default function AdminSettingsManagementClient() {
  const [settings, setSettings] =
    useState<AdminPlatformSettingsPayload>(DEFAULT_SETTINGS);

  const [savedSettings, setSavedSettings] =
    useState<AdminPlatformSettingsPayload>(DEFAULT_SETTINGS);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let isActive = true;

    getAdminSettings()
      .then((response) => {
        if (!isActive) return;

        const payload = createPayload(response.data.settings);

        setSettings(payload);
        setSavedSettings(payload);
      })
      .catch((error: unknown) => {
        if (!isActive) return;

        console.error("Failed to load platform settings:", error);

        toast.error(
          error instanceof Error
            ? error.message
            : "Failed to load platform settings."
        );
      })
      .finally(() => {
        if (isActive) {
          setIsLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, []);

  const updateField = (
    field: keyof AdminPlatformSettingsPayload,
    value: string
  ) => {
    setSettings((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const hasChanges = JSON.stringify(settings) !== JSON.stringify(savedSettings);

  const handleReset = () => {
    setSettings(savedSettings);
  };

  const handleReload = async () => {
    setIsLoading(true);

    try {
      const response = await getAdminSettings();
      const payload = createPayload(response.data.settings);

      setSettings(payload);
      setSavedSettings(payload);

      toast.success("Settings reloaded successfully.");
    } catch (error) {
      console.error("Failed to reload platform settings:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to reload platform settings."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (!settings.platformName.trim()) {
      toast.error("Platform name is required.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settings.supportEmail.trim())) {
      toast.error("Please enter a valid support email.");
      return;
    }

    setIsSaving(true);

    try {
      const response = await updateAdminSettings(settings);
      const payload = createPayload(response.data.settings);

      setSettings(payload);
      setSavedSettings(payload);

      toast.success("Platform settings updated successfully.");
    } catch (error) {
      console.error("Failed to save platform settings:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to save platform settings."
      );
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-80 items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <div className="size-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          Loading platform settings...
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Platform Settings
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage CuraNova platform information and policies.
          </p>
        </div>

        <button
          type="button"
          onClick={handleReload}
          disabled={isSaving || isLoading}
          className="rounded-lg border px-4 py-2 text-sm font-medium transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
        >
          Reload Settings
        </button>
      </div>

      <section className="space-y-5 rounded-xl border bg-card p-5 sm:p-6">
        <div>
          <h2 className="font-semibold">Platform Identity</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Basic information about your platform.
          </p>
        </div>

        <div className="space-y-2">
          <label htmlFor="platformName" className="text-sm font-medium">
            Platform Name
          </label>

          <input
            id="platformName"
            type="text"
            value={settings.platformName}
            maxLength={100}
            onChange={(event) =>
              updateField("platformName", event.target.value)
            }
            className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>
      </section>

      <section className="space-y-5 rounded-xl border bg-card p-5 sm:p-6">
        <div>
          <h2 className="font-semibold">Support Information</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Contact information for patients and healthcare providers.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <label htmlFor="supportEmail" className="text-sm font-medium">
              Support Email
            </label>

            <input
              id="supportEmail"
              type="email"
              value={settings.supportEmail}
              maxLength={254}
              onChange={(event) =>
                updateField("supportEmail", event.target.value)
              }
              className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="supportPhone" className="text-sm font-medium">
              Support Phone
            </label>

            <input
              id="supportPhone"
              type="text"
              value={settings.supportPhone}
              maxLength={30}
              onChange={(event) =>
                updateField("supportPhone", event.target.value)
              }
              className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="supportAddress" className="text-sm font-medium">
              Support Address
            </label>

            <input
              id="supportAddress"
              type="text"
              value={settings.supportAddress}
              maxLength={300}
              onChange={(event) =>
                updateField("supportAddress", event.target.value)
              }
              className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="supportHours" className="text-sm font-medium">
              Support Hours
            </label>

            <input
              id="supportHours"
              type="text"
              value={settings.supportHours}
              maxLength={150}
              placeholder="Saturday - Thursday, 9 AM - 6 PM"
              onChange={(event) =>
                updateField("supportHours", event.target.value)
              }
              className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>
      </section>

      <section className="space-y-4 rounded-xl border bg-card p-5 sm:p-6">
        <div>
          <h2 className="font-semibold">Health Disclaimer</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Medical information disclaimer for platform users.
          </p>
        </div>

        <textarea
          value={settings.healthDisclaimer}
          rows={5}
          maxLength={3000}
          onChange={(event) =>
            updateField("healthDisclaimer", event.target.value)
          }
          className="w-full resize-y rounded-lg border bg-background px-3 py-2.5 text-sm leading-6 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        />

        <p className="text-right text-xs text-muted-foreground">
          {settings.healthDisclaimer.length}/3000
        </p>
      </section>

      <section className="space-y-4 rounded-xl border bg-card p-5 sm:p-6">
        <div>
          <h2 className="font-semibold">Booking Policy</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Appointment and booking policy information.
          </p>
        </div>

        <textarea
          value={settings.bookingPolicy}
          rows={5}
          maxLength={3000}
          onChange={(event) => updateField("bookingPolicy", event.target.value)}
          className="w-full resize-y rounded-lg border bg-background px-3 py-2.5 text-sm leading-6 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        />

        <p className="text-right text-xs text-muted-foreground">
          {settings.bookingPolicy.length}/3000
        </p>
      </section>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={handleReset}
          disabled={!hasChanges || isSaving}
          className="rounded-lg border px-5 py-2.5 text-sm font-medium transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
        >
          Discard Changes
        </button>

        <button
          type="button"
          onClick={handleSave}
          disabled={!hasChanges || isSaving}
          className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSaving ? "Saving..." : "Save Settings"}
        </button>
      </div>
    </div>
  );
}
