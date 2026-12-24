import { z } from "zod";

export const updateUserProfileSchema = z
  .object({
    phoneNumber: z
      .string()
      .trim()
      .min(5, "Phone number must be at least 5 characters.")
      .max(20, "Phone number cannot exceed 20 characters.")
      .regex(/^\+?[0-9\s()-]+$/, "Please provide a valid phone number.")
      .optional(),

    bio: z
      .string()
      .trim()
      .max(1000, "Bio cannot exceed 1000 characters.")
      .optional(),

    avatarUrl: z
      .string()
      .trim()
      .url("Please provide a valid avatar URL.")
      .max(2048, "Avatar URL cannot exceed 2048 characters.")
      .optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one profile field must be provided.",
  });

export type UpdateUserProfileInput = z.infer<typeof updateUserProfileSchema>;
