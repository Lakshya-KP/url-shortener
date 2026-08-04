import { z } from "zod";

export const listUrlsSchema = z.object({

    page: z.coerce
        .number()
        .int()
        .min(1)
        .default(1),

    limit: z.coerce
        .number()
        .int()
        .min(1)
        .max(100)
        .default(20),

    search: z
        .string()
        .trim()
        .max(255)
        .optional(),

    status: z
        .enum([
            "all",
            "active",
            "inactive",
            "expired",
        ])
        .default("all"),

    sortBy: z
        .enum([
            "createdAt",
            "updatedAt",
            "clickCount",
            "lastClickedAt",
            "title",
        ])
        .default("createdAt"),

    sortOrder: z
        .enum(["asc", "desc"])
        .default("desc"),

});

export type ListUrlsQuery = z.infer<
    typeof listUrlsSchema
>;

export const aliasAvailabilitySchema = z.object({
    alias: z
        .string()
        .trim()
        .min(1, "alias is required")
        .max(64),
});

export type AliasAvailabilityQuery = z.infer<
    typeof aliasAvailabilitySchema
>;

export const unlockUrlSchema = z.object({
    password: z
        .string()
        .min(1, "Password is required")
        .max(100),
});

export type UnlockUrlInput = z.infer<
    typeof unlockUrlSchema
>;
