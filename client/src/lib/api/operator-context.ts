const RAW_API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

// Normalize the API URL to avoid duplicate /api/v1 prefixes.
const API_BASE_URL = RAW_API_BASE_URL.replace(/\/+$/, "").replace(
  /\/api\/v1$/i,
  ""
);

const OPERATOR_CONTEXT_URL = `${API_BASE_URL}/api/v1/operator-context`;

export interface OperatorContextClinic {
  id: string;
  name: string;
  slug: string;
  address: unknown;
  contact: unknown;
}

export interface OperatorContextUser {
  id: string;
  name: string;
  email: string;
}

export interface OperatorContextDoctor {
  id: string;
  name: string;
  professionalTitle: string;
  experienceYears: number;
  isAcceptingPatients: boolean;
  clinicIds: string[];
}

export interface OperatorContext {
  operator: OperatorContextUser;
  clinics: OperatorContextClinic[];
  doctors: OperatorContextDoctor[];
  doctorsByClinic: { clinicId: string; doctors: OperatorContextDoctor[] }[];
}

interface OperatorContextResponse {
  success: boolean;
  message?: string;
  data?: OperatorContext;
}

async function getAuthToken(): Promise<string> {
  const response = await fetch("/api/auth/token", {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Unable to authenticate your session.");
  }

  const result = (await response.json()) as {
    token?: string;
  };

  if (!result.token) {
    throw new Error("Authentication token was not found.");
  }

  return result.token;
}

export async function getOperatorContext(): Promise<OperatorContext> {
  const token = await getAuthToken();

  const response = await fetch(OPERATOR_CONTEXT_URL, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
    credentials: "include",
    cache: "no-store",
  });

  const result = (await response.json()) as OperatorContextResponse;

  if (!response.ok || !result.success || !result.data) {
    throw new Error(result.message || "Failed to load operator information.");
  }

  return result.data;
}
