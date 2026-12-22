export const APP_NAME = "CuraNova";

export const API_PREFIX = "/api";
export const API_VERSION = "v1";
export const API_BASE_URL = `${API_PREFIX}/${API_VERSION}`;

// User Roles
export const USER_ROLES = {
  ADMIN: "admin",
  DOCTOR: "doctor",
  OPERATOR: "operator",
  PATIENT: "patient",
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

// Public registration can only create patient accounts.
// Doctor and Operator access requires admin approval.
export const ASSIGNABLE_ROLES = [USER_ROLES.PATIENT] as const;

// Roles available for doctor/clinic applications.
export const APPLICATION_ROLES = [
  USER_ROLES.DOCTOR,
  USER_ROLES.OPERATOR,
] as const;

// Account Status
export const ACCOUNT_STATUS = {
  ACTIVE: "active",
  INACTIVE: "inactive",
  SUSPENDED: "suspended",
  DELETED: "deleted",
} as const;

export type AccountStatus =
  (typeof ACCOUNT_STATUS)[keyof typeof ACCOUNT_STATUS];

// Doctor Verification Status
export const DOCTOR_VERIFICATION_STATUS = {
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
} as const;

export type DoctorVerificationStatus =
  (typeof DOCTOR_VERIFICATION_STATUS)[keyof typeof DOCTOR_VERIFICATION_STATUS];

// Appointment Status
export const APPOINTMENT_STATUS = {
  PENDING: "pending",
  CONFIRMED: "confirmed",
  IN_PROGRESS: "in-progress",
  COMPLETED: "completed",
  CANCELLED: "cancelled",
} as const;

export type AppointmentStatus =
  (typeof APPOINTMENT_STATUS)[keyof typeof APPOINTMENT_STATUS];

// Payment Status
export const PAYMENT_STATUS = {
  UNPAID: "unpaid",
  PENDING: "pending",
  PAID: "paid",
  FAILED: "failed",
  REFUNDED: "refunded",
  CANCELLED: "cancelled",
} as const;

export type PaymentStatus =
  (typeof PAYMENT_STATUS)[keyof typeof PAYMENT_STATUS];

// Payment Gateway
export const PAYMENT_GATEWAYS = {
  SSLCOMMERZ: "sslcommerz",
  STRIPE: "stripe",
} as const;

export type PaymentGateway =
  (typeof PAYMENT_GATEWAYS)[keyof typeof PAYMENT_GATEWAYS];

// Consultation Mode
export const CONSULTATION_MODE = {
  ONLINE: "online",
  IN_PERSON: "in-person",
} as const;

export type ConsultationMode =
  (typeof CONSULTATION_MODE)[keyof typeof CONSULTATION_MODE];

// Common Pagination
export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
} as const;
