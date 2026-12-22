import { z } from "zod";

// ============================================
// Common Validation
// ============================================

// HH:mm time format (24-hour)
const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

// MongoDB ObjectId validation
const objectIdRegex = /^[a-f\d]{24}$/i;

// Check whether a date is today or in the future
const isTodayOrFuture = (date: Date): boolean => {
  const today = new Date();

  today.setHours(0, 0, 0, 0);

  const selectedDate = new Date(date);
  selectedDate.setHours(0, 0, 0, 0);

  return selectedDate >= today;
};

// ============================================
// Create Slot Validation
// ============================================

/**
 * doctorId is intentionally excluded.
 * Backend gets doctorId from the authenticated user.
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
  .refine((data) => isTodayOrFuture(data.date), {
    message: "Slot date cannot be in the past",
    path: ["date"],
  });

// ============================================
// Update Slot Validation
// ============================================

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
  .refine((data) => data.date === undefined || isTodayOrFuture(data.date), {
    message: "Slot date cannot be in the past",
    path: ["date"],
  })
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

// ============================================
// Slot ID Validation
// ============================================

export const slotIdSchema = z.object({
  slotId: z.string().regex(objectIdRegex, "Invalid slot ID"),
});

// ============================================
// TypeScript Types
// ============================================

export type CreateSlotInput = z.infer<typeof createSlotSchema>;

export type UpdateSlotInput = z.infer<typeof updateSlotSchema>;

export type SlotIdInput = z.infer<typeof slotIdSchema>;
