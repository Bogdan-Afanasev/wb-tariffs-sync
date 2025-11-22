import dotenv from "dotenv";
import { z } from "zod";
dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.union([z.undefined(), z.enum(["development", "production"])]),
  POSTGRES_HOST: z.string().optional(),
  POSTGRES_PORT: z
    .string()
    .regex(/^[0-9]+$/)
    .transform((v) => parseInt(v))
    .optional(),
  POSTGRES_DB: z.string().optional(),
  POSTGRES_USER: z.string().optional(),
  POSTGRES_PASSWORD: z.string().optional(),
  APP_PORT: z.string().optional(),
  WB_API_TOKEN: z.string().optional(),
  GOOGLE_SERVICE_ACCOUNT_JSON: z.string().optional(),
  GOOGLE_SERVICE_ACCOUNT_FILE: z.string().optional(),
  GOOGLE_SHEET_IDS: z.string().optional(),
  FETCH_CRON: z.string().optional(),
  SYNC_CRON: z.string().optional(),
  DAYS_TO_CHECK: z.string().optional(),
  REQUEST_DELAY_MS: z.string().optional(),
});

const parsed = envSchema.parse(process.env);

export default {
  NODE_ENV: parsed.NODE_ENV,
  POSTGRES_HOST: parsed.POSTGRES_HOST ?? "localhost",
  POSTGRES_PORT: parsed.POSTGRES_PORT ?? 5432,
  POSTGRES_DB: parsed.POSTGRES_DB ?? "postgres",
  POSTGRES_USER: parsed.POSTGRES_USER ?? "postgres",
  POSTGRES_PASSWORD: parsed.POSTGRES_PASSWORD ?? "postgres",
  APP_PORT: parsed.APP_PORT ?? 5000,
  WB_API_TOKEN: parsed.WB_API_TOKEN,
  GOOGLE_SERVICE_ACCOUNT_JSON: parsed.GOOGLE_SERVICE_ACCOUNT_JSON,
  GOOGLE_SERVICE_ACCOUNT_FILE: parsed.GOOGLE_SERVICE_ACCOUNT_FILE,
  GOOGLE_SHEET_IDS: parsed.GOOGLE_SHEET_IDS,
  FETCH_CRON: parsed.FETCH_CRON ?? "0 * * * *",
  SYNC_CRON: parsed.SYNC_CRON ?? "0 * * * *",
  DAYS_TO_CHECK: parsed.DAYS_TO_CHECK ?? "1",
  REQUEST_DELAY_MS: parsed.REQUEST_DELAY_MS ?? "1200",
};
