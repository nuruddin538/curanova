export interface InitiatePaymentResponse {
  success: boolean;
  message: string;
  data: {
    paymentId: string;
    transactionId: string;
    gatewayUrl: string;
  };
}

const API_ORIGIN = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

async function getAuthToken(): Promise<string> {
  const response = await fetch("/api/auth/token", {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Please sign in again to continue.");
  }

  const result = (await response.json()) as {
    token?: string;
    data?: {
      token?: string;
    };
  };

  const token = result.token || result.data?.token;

  if (!token) {
    throw new Error("Authentication token was not returned.");
  }

  return token;
}

export async function initiateAppointmentPayment(
  appointmentId: string
): Promise<InitiatePaymentResponse> {
  const token = await getAuthToken();

  const response = await fetch(`${API_ORIGIN}/api/v1/payments/initiate`, {
    method: "POST",
    credentials: "include",
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ appointmentId }),
  });

  const result = (await response
    .json()
    .catch(() => null)) as InitiatePaymentResponse | null;

  if (!response.ok || !result?.success || !result.data?.gatewayUrl) {
    throw new Error(
      result?.message || "Unable to start payment. Please try again."
    );
  }

  return result;
}
