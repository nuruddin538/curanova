import { z } from "zod";

const objectIdRegex = /^[a-f\d]{24}$/i;

export const createAppointmentSchema = z
  .object({
    slotId: z
      .string()
      .regex(objectIdRegex, "Please select a valid appointment slot."),

    symptoms: z
      .string()
      .trim()
      .max(2000, "Symptoms cannot exceed 2000 characters.")
      .optional(),

    patientNotes: z
      .string()
      .trim()
      .max(2000, "Patient notes cannot exceed 2000 characters.")
      .optional(),
  })
  .strict();

export type CreateAppointmentInput = z.infer<typeof createAppointmentSchema>;
