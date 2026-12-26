export interface PublicPlatformSettings {
  platformName: string;
  supportEmail: string;
  supportPhone: string;
  supportAddress: string;
  supportHours: string;
  healthDisclaimer: string;
  bookingPolicy: string;
}

export interface PublicSettingsResponse {
  success: boolean;
  message: string;
  data: {
    settings: PublicPlatformSettings;
  };
}

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

export async function getPublicSettings(): Promise<PublicSettingsResponse> {
  const response = await fetch(`${API_URL}/public/settings`, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    cache: "no-store",
  });

  const result: unknown = await response.json();

  if (!response.ok) {
    const message =
      typeof result === "object" &&
      result !== null &&
      "message" in result &&
      typeof result.message === "string"
        ? result.message
        : "Failed to load public platform settings.";

    throw new Error(message);
  }

  return result as PublicSettingsResponse;
}
