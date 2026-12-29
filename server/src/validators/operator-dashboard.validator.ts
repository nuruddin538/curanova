import { z } from "zod";

const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Time must use HH:mm format.");

export const createOperatorSlotSchema = z
  .object({
    clinicId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid clinic ID."),
    doctorId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid doctor ID."),
    date: z.coerce.date(),
    startTime: timeSchema,
    endTime: timeSchema,
    consultationFee: z.number().positive().max(100000),
    consultationMode: z.enum(["online", "in-person"]),
  })
  .refine((value) => value.startTime < value.endTime, {
    message: "End time must be later than start time.",
    path: ["endTime"],
  })
  .refine(
    (value) => {
      const date = new Date(value.date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      date.setHours(0, 0, 0, 0);
      return date >= today;
    },
    {
      message: "Slot date cannot be in the past.",
      path: ["date"],
    }
  );

export const updateOperatorSlotSchema = z
  .object({
    startTime: timeSchema.optional(),
    endTime: timeSchema.optional(),
    consultationFee: z.number().positive().max(100000).optional(),
    consultationMode: z.enum(["online", "in-person"]).optional(),
    isActive: z.boolean().optional(),
    status: z.enum(["available", "blocked"]).optional(),
  })
  .refine(
    (value) => Object.values(value).some((item) => item !== undefined),
    "At least one field must be provided."
  );

export const queueQuerySchema = z.object({
  clinicId: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid clinic ID.")
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  date: z.string().optional(),
  status: z
    .enum(["pending", "confirmed", "in-progress", "completed", "cancelled"])
    .optional(),
});

export const updateAppointmentProgressSchema = z.object({
  status: z.enum(["in-progress", "completed"]),
});

export const attendanceSchema = z.object({
  attendance: z.enum(["present", "absent"]),
});

export const createPrescriptionSchema = z.object({
  diagnosis: z.string().trim().min(2).max(2000),
  medicines: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(150),
        dosage: z.string().trim().min(1).max(100),
        frequency: z.string().trim().min(1).max(100),
        duration: z.string().trim().min(1).max(100),
        instructions: z.string().trim().max(500).optional(),
      })
    )
    .min(1)
    .max(30),
  advice: z.string().trim().max(5000).optional(),
  followUpDate: z.coerce.date().optional(),
});

export const createConsultationNoteSchema = z.object({
  title: z.string().trim().min(2).max(200),
  content: z.string().trim().min(2).max(20000),
  attachments: z
    .array(
      z.object({
        url: z.string().url(),
        fileName: z.string().trim().min(1).max(255),
        mimeType: z.enum(["application/pdf", "image/jpeg", "image/png"]),
      })
    )
    .max(5)
    .default([]),
});
