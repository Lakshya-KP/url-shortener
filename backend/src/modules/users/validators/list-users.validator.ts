import { z } from "zod";

export const listUsersSchema = z.object({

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

    role: z
        .enum(["all", "USER", "ADMIN"])
        .default("all"),

    sortBy: z
        .enum(["createdAt", "name", "email"])
        .default("createdAt"),

    sortOrder: z
        .enum(["asc", "desc"])
        .default("desc"),

});

export type ListUsersQuery = z.infer<
    typeof listUsersSchema
>;
