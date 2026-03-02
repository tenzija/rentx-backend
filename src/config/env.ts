import { z } from "zod";

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(4000),

  API_URL: z.string().url(),
  APP_URL: z.string().url(),

  MONGO_URI: z.string().min(10),

  JWT_ACCESS_SECRET: z.string().min(16),
  ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().default(900),

  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().default(30),

  MAIL_PROVIDER: z.enum(["resend", "sendgrid"]).default("resend"),
  RESEND_API_KEY: z.string().optional(),
  RESEND_FROM: z.string().optional(),
  SENDGRID_API_KEY: z.string().optional(),
  SENDGRID_FROM: z.string().optional(),

  CHAIN_RPC_URL: z.string().min(8),
  CHAIN_ID: z.coerce.number(),

  BOOKING_NFT_ADDRESS: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
  MARKETPLACE_ADDRESS: z.string().regex(/^0x[a-fA-F0-9]{40}$/),

  QUOTE_SIGNER_PRIVATE_KEY: z.string().regex(/^0x[a-fA-F0-9]{64}$/),
  MANAGER_PRIVATE_KEY: z.string().regex(/^0x[a-fA-F0-9]{64}$/).optional(),

  METADATA_BASE_URL: z.string().url(),

  R2_S3_ENDPOINT: z.string().url().optional(),
  R2_BUCKET: z.string().min(3).optional(),
  R2_ACCESS_KEY_ID: z.string().min(3).optional(),
  R2_SECRET_ACCESS_KEY: z.string().min(8).optional(),
  R2_PUBLIC_BASE_URL: z.string().url().optional(),
  R2_REGION: z.string().default("auto"),
  R2_PRESIGN_TTL_SECONDS: z.coerce.number().default(900),
});

export type Env = z.infer<typeof EnvSchema>;

export function loadEnv(): Env {
  const parsed = EnvSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error(parsed.error.flatten().fieldErrors);
    throw new Error("Invalid environment variables");
  }
  return parsed.data;
}
