import { authClient } from "../auth.client";

const API_VERSION_PREFIX = "/api/v1";

const configuredApiUrl =
  process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000";

const normalizedApiUrl = configuredApiUrl.replace(/\/+$/, "");

const API_BASE_URL = normalizedApiUrl.endsWith(API_VERSION_PREFIX)
  ? normalizedApiUrl
  : `${normalizedApiUrl}${API_VERSION_PREFIX}`;

export interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: unknown;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly data?: unknown
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface ApiRequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  authenticated?: boolean;
}

/**
 * Centralized API request handler.
 * Automatically attaches Better Auth JWT to protected requests.
 */
export const apiRequest = async <T>(
  endpoint: string,
  options: ApiRequestOptions = {}
): Promise<T> => {
  const {
    authenticated = true,
    headers: customHeaders,
    body,
    ...requestOptions
  } = options;

  const headers = new Headers(customHeaders);

  let requestBody: BodyInit | undefined;

  if (body !== undefined && body !== null) {
    if (
      body instanceof FormData ||
      body instanceof URLSearchParams ||
      typeof body === "string" ||
      body instanceof Blob
    ) {
      requestBody = body;
    } else {
      requestBody = JSON.stringify(body);
      headers.set("Content-Type", "application/json");
    }
  }

  if (authenticated) {
    const { data, error } = await authClient.token();

    if (error || !data?.token) {
      throw new ApiError("Authentication required. Please sign in again.", 401);
    }

    headers.set("Authorization", `Bearer ${data.token}`);
  }

  const normalizedEndpoint = endpoint.startsWith("/")
    ? endpoint
    : `/${endpoint}`;

  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${normalizedEndpoint}`, {
      ...requestOptions,
      headers,
      body: requestBody,
      credentials: "include",
    });
  } catch {
    throw new ApiError("Unable to connect to the server. Please try again.", 0);
  }

  const responseData: unknown =
    response.status === 204 ? null : await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      typeof responseData === "object" &&
      responseData !== null &&
      "message" in responseData &&
      typeof responseData.message === "string"
        ? responseData.message
        : "Something went wrong. Please try again.";

    throw new ApiError(message, response.status, responseData);
  }

  return responseData as T;
};
