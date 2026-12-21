import { z } from "zod";

// HH:mm time format (24-hour)
const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

// MongoDB ObjectId validation
const objectIdRegex = /^[a-f\d]{24}$/i;

/**
 * Create Slot Validation
 *
 * doctorId is intentionally excluded.
 * Backend will get doctorId from the authenticated user.
 */
export const createSlotSchema = z
  .object({
    clinicId: z.string().regex(objectIdRegex, "Invalid clinic ID").optional(),

    date: z.coerce.date(),

    startTime: z
      .string()
      .regex(timeRegex, "Start time must be in HH:mm format"),

    endTime: z.string().regex(timeRegex, "End time must be in HH:mm format"),

    consultationFee: z.number().min(0, "Consultation fee cannot be negative"),

    consultationMode: z.enum(["online", "in-person"]),
  })
  .strict()
  .refine((data) => data.startTime < data.endTime, {
    message: "End time must be after start time",
    path: ["endTime"],
  })
  .refine(
    (data) => {
      const today = new Date();
      const slotDate = new Date(data.date);

      today.setHours(0, 0, 0, 0);
      slotDate.setHours(0, 0, 0, 0);

      return slotDate >= today;
    },
    {
      message: "Slot date cannot be in the past",
      path: ["date"],
    }
  );

/**
 * Update Slot Validation
 */
export const updateSlotSchema = z
  .object({
    date: z.coerce.date().optional(),

    startTime: z
      .string()
      .regex(timeRegex, "Start time must be in HH:mm format")
      .optional(),

    endTime: z
      .string()
      .regex(timeRegex, "End time must be in HH:mm format")
      .optional(),

    consultationFee: z
      .number()
      .min(0, "Consultation fee cannot be negative")
      .optional(),

    consultationMode: z.enum(["online", "in-person"]).optional(),

    isActive: z.boolean().optional(),
  })
  .strict()
  .refine(
    (data) => {
      if (data.startTime && data.endTime) {
        return data.startTime < data.endTime;
      }

      return true;
    },
    {
      message: "End time must be after start time",
      path: ["endTime"],
    }
  )
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: "At least one field is required to update a slot",
  });

/**
 * Slot ID Validation
 */
export const slotIdSchema = z.object({
  slotId: z.string().regex(objectIdRegex, "Invalid slot ID"),
});

/**
 * TypeScript Types
 */
export type CreateSlotInput = z.infer<typeof createSlotSchema>;

export type UpdateSlotInput = z.infer<typeof updateSlotSchema>;

export type SlotIdInput = z.infer<typeof slotIdSchema>;
