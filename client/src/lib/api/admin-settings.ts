export interface AdminPlatformSettings {
  _id: string;
  key: string;
  platformName: string;
  supportEmail: string;
  supportPhone: string;
  supportAddress: string;
  supportHours: string;
  healthDisclaimer: string;
  bookingPolicy: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminPlatformSettingsPayload {
  platformName: string;
  supportEmail: string;
  supportPhone: string;
  supportAddress: string;
  supportHours: string;
  healthDisclaimer: string;
  bookingPolicy: string;
}

interface AdminSettingsResponse {
  success: boolean;
  message: string;
  data: {
    settings: AdminPlatformSettings;
  };
}

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const getAuthToken = async (): Promise<string> => {
  const response = await fetch("/api/auth/token", {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Your session has expired. Please sign in again.");
  }

  const result = (await response.json()) as {
    token?: string;
    data?: { token?: string };
  };

  const token = result.token || result.data?.token;

  if (!token) {
    throw new Error("Unable to retrieve authentication token.");
  }

  return token;
};

const request = async <T>(
  path: string,
  options: RequestInit = {}
): Promise<T> => {
  const token = await getAuthToken();

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: "include",
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  const result = (await response.json()) as T & {
    success?: boolean;
    message?: string;
  };

  if (!response.ok || result.success === false) {
    throw new Error(
      result.message || "Something went wrong. Please try again."
    );
  }

  return result;
};

export const getAdminSettings = async (): Promise<AdminSettingsResponse> => {
  return request<AdminSettingsResponse>("/api/v1/admin/settings");
};

export const updateAdminSettings = async (
  payload: AdminPlatformSettingsPayload
): Promise<AdminSettingsResponse> => {
  return request<AdminSettingsResponse>("/api/v1/admin/settings", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
};
