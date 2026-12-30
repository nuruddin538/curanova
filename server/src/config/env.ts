import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),

  PORT: z.coerce.number().default(5000),

  CLIENT_URL: z.string().url(),

  // Optional comma-separated list of additional browser origins allowed by CORS.
  // Example: https://curanova-client.vercel.app,https://www.curanova.com
  CORS_ORIGINS: z.string().optional(),

  MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),

  DB_NAME: z.string().min(1, "DB_NAME is required"),

  BETTER_AUTH_URL: z.string().url(),

  BETTER_AUTH_SECRET: z.string().optional(),

  GEMINI_API_KEY: z.string().optional(),

  IMGBB_API_KEY: z.string().optional(),

  SSL_STORE_ID: z.string().optional(),

  SSL_STORE_PASSWORD: z.string().optional(),

  API_PUBLIC_URL: z.string().url().optional(),

  SSL_IS_LIVE: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error("Invalid environment variables:", z.treeifyError(result.error));
  process.exit(1);
}

export const env = result.data;

export type Env = z.infer<typeof envSchema>;
