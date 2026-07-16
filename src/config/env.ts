import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
    NODE_ENV: z.enum([
        "development",
        "production",
        "test",
    ]),

    PORT: z.coerce.number(),

    DATABASE_URL: z.string(),

    JWT_ACCESS_SECRET: z.string(),

    JWT_REFRESH_SECRET: z.string(),

    ACCESS_TOKEN_EXPIRY: z.string(),

    REFRESH_TOKEN_EXPIRY: z.string(),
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