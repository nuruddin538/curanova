import { z } from "zod";

export const createSupportTicketSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must contain at least 2 characters.")
      .max(100, "Name cannot exceed 100 characters."),

    email: z
      .string()
      .trim()
      .email("Please provide a valid email address.")
      .max(254, "Email address is too long.")
      .transform((value) => value.toLowerCase()),

    subject: z
      .string()
      .trim()
      .min(3, "Subject must contain at least 3 characters.")
      .max(150, "Subject cannot exceed 150 characters."),

    message: z
      .string()
      .trim()
      .min(10, "Message must contain at least 10 characters.")
      .max(5000, "Message cannot exceed 5000 characters."),
  })
  .strict();

export type CreateSupportTicketInput = z.infer<
  typeof createSupportTicketSchema
>;
