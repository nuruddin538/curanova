import { z } from "zod";

// ============================================
// Common Validation
// ============================================

const objectIdRegex = /^[a-f\d]{24}$/i;

const objectIdSchema = z
  .string()
  .regex(objectIdRegex, "Invalid MongoDB ObjectId.");

const verificationDocumentSchema = z
  .object({
    documentType: z
      .string()
      .trim()
      .min(2, "Document type is required.")
      .max(100),

    documentUrl: z
      .string()
      .trim()
      .url("Please provide a valid document URL.")
      .max(2048),
  })
  .strict();

const qualificationSchema = z
  .object({
    degree: z.string().trim().min(2).max(150),

    institution: z.string().trim().min(2).max(200),

    passingYear: z.number().int().min(1950).max(2100).optional(),
  })
  .strict();

const commonApplicationFields = {
  applicantMessage: z.string().trim().max(2000).optional(),

  verificationDocuments: z
    .array(verificationDocumentSchema)
    .min(1, "At least one verification document is required.")
    .max(10),
};

// ============================================
// Doctor Application
// ============================================

const doctorApplicationSchema = z
  .object({
    requestedRole: z.literal("doctor"),

    ...commonApplicationFields,

    professionalTitle: z
      .string()
      .trim()
      .min(2, "Professional title is required.")
      .max(120),

    profileImageUrl: z
      .string()
      .trim()
      .url("Please provide a valid profile image URL.")
      .max(2048)
      .refine(
        (value) => /^https?:\/\//i.test(value),
        "Profile image URL must use http:// or https://."
      )
      .optional()
      .or(z.literal("")),

    qualifications: z
      .array(qualificationSchema)
      .min(1, "At least one qualification is required.")
      .max(20),

    licenseNumber: z
      .string()
      .trim()
      .min(2, "Medical license number is required.")
      .max(100),

    licenseCountry: z.string().trim().min(2).max(100).default("Bangladesh"),

    experienceYears: z.number().int().min(0).max(80),

    consultationFees: z
      .object({
        online: z.number().min(0),
        inPerson: z.number().min(0),
      })
      .strict(),

    consultationModes: z
      .array(z.enum(["online", "in-person"]))
      .min(1, "Select at least one consultation mode.")
      .max(2)
      .refine(
        (modes) => new Set(modes).size === modes.length,
        "Duplicate consultation modes are not allowed."
      ),

    departmentIds: z
      .array(objectIdSchema)
      .min(1, "Select at least one department.")
      .max(20),
  })
  .strict();

// ============================================
// Operator Application
// ============================================

const operatorApplicationSchema = z
  .object({
    requestedRole: z.literal("operator"),

    ...commonApplicationFields,

    clinicId: objectIdSchema.optional(),

    clinicName: z.string().trim().min(2).max(200).optional(),

    clinicAddress: z.string().trim().min(5).max(500).optional(),

    clinicPhone: z.string().trim().min(5).max(20).optional(),

    clinicRegistrationNumber: z.string().trim().min(2).max(100).optional(),
  })
  .strict()
  .refine(
    (data) =>
      Boolean(data.clinicId) ||
      Boolean(data.clinicName && data.clinicAddress && data.clinicPhone),
    {
      message:
        "Select an existing clinic or provide a clinic name, address, and contact phone.",
      path: ["clinicId"],
    }
  );

// ============================================
// Create Application
// ============================================

export const createDoctorApplicationSchema = z.discriminatedUnion(
  "requestedRole",
  [doctorApplicationSchema, operatorApplicationSchema]
);

// ============================================
// Admin Review
// ============================================

export const reviewDoctorApplicationSchema = z
  .object({
    action: z.enum(["approve", "reject"]),

    rejectionReason: z.string().trim().min(5).max(1000).optional(),
  })
  .strict()
  .refine((data) => data.action !== "reject" || Boolean(data.rejectionReason), {
    message: "A rejection reason is required.",
    path: ["rejectionReason"],
  });

// ============================================
// Application ID
// ============================================

export const doctorApplicationIdSchema = z
  .object({
    applicationId: objectIdSchema,
  })
  .strict();

// ============================================
// Inferred Types
// ============================================

export type CreateDoctorApplicationInput = z.infer<
  typeof createDoctorApplicationSchema
>;

export type ReviewDoctorApplicationInput = z.infer<
  typeof reviewDoctorApplicationSchema
>;

export type DoctorApplicationIdInput = z.infer<
  typeof doctorApplicationIdSchema
>;
