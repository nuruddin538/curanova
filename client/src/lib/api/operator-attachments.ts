import type { ConsultationNoteAttachment } from "@/lib/api/operator-dashboard";

const RAW_API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const API_BASE_URL = RAW_API_BASE_URL.replace(/\/+$/, "").replace(
  /\/api\/v1$/i,
  ""
);

const OPERATOR_API_URL = `${API_BASE_URL}/api/v1/operator-dashboard`;

async function getAuthToken(): Promise<string> {
  const response = await fetch("/api/auth/token", {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Unable to authenticate. Please sign in again.");
  }

  const result = (await response.json()) as { token?: string };

  if (!result.token) {
    throw new Error("Authentication token is missing.");
  }

  return result.token;
}

interface UploadResponse {
  attachment: ConsultationNoteAttachment;
  size: number;
}

export async function uploadOperatorConsultationAttachment(
  appointmentId: string,
  file: File
): Promise<UploadResponse> {
  const token = await getAuthToken();

  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(
    `${OPERATOR_API_URL}/appointments/${appointmentId}/attachments`,
    {
      method: "POST",
      credentials: "include",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    }
  );

  const result = (await response.json()) as {
    success?: boolean;
    message?: string;
    data?: UploadResponse;
  };

  if (!response.ok || !result.success || !result.data) {
    throw new Error(result.message || "Unable to upload PDF.");
  }

  return result.data;
}

export async function downloadOperatorConsultationAttachment(
  attachment: ConsultationNoteAttachment
): Promise<void> {
  const token = await getAuthToken();

  const response = await fetch(attachment.url, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error("Unable to download this PDF.");
  }

  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);

  try {
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = attachment.fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
