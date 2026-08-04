import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
    NODE_ENV: z.enum([
        "development",
        "production",
        "test",
    ]),

    PORT: z.coerce.number(),

    // Pooled connection (Supabase/Supavisor port 6543) used for queries.
    DATABASE_URL: z.string(),

    // Direct connection (port 5432). Prisma Migrate needs a real session, so
    // DDL cannot go through a transaction-mode pooler. Falls back to
    // DATABASE_URL when the two are the same, as with plain local Postgres.
    DIRECT_URL: z.string().optional(),

    JWT_ACCESS_SECRET: z.string(),

    JWT_REFRESH_SECRET: z.string(),

    ACCESS_TOKEN_EXPIRY: z.string(),

    REFRESH_TOKEN_EXPIRY: z.string(),

    // Origin short links are built against, e.g. https://sho.rt
    BASE_URL: z
        .url()
        .default("http://localhost:3000"),

    // Origin allowed to call the API with credentials (the Angular app).
    CORS_ORIGIN: z
        .string()
        .default("http://localhost:4200"),

    SHORT_CODE_LENGTH: z.coerce
        .number()
        .int()
        .min(4)
        .max(32)
        .default(7),

    // Salt for hashing visitor IPs before they are stored.
    CLICK_HASH_SALT: z
        .string()
        .min(16, "CLICK_HASH_SALT must be at least 16 characters"),

    // Number of reverse proxies in front of the app. Getting this wrong breaks
    // per-IP rate limiting and geo lookups. Render alone is 1; Render behind a
    // Netlify proxy is 2. Only applied when NODE_ENV=production.
    TRUST_PROXY_HOPS: z.coerce
        .number()
        .int()
        .min(0)
        .max(10)
        .default(1),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
    console.error(
        "Invalid environment variables",
    );

    console.error(parsed.error.format());

    process.exit(1);
}

export const env = parsed.data;
