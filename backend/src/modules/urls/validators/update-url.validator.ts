import { z } from "zod";

import {
    expiresAtSchema,
    originalUrlSchema,
} from "./create-url.validator.js";

/**
 * Every field is optional. `null` is meaningful and distinct from omitted — it
 * clears the value (remove the expiry, the title, or the password).
 */
export const updateUrlSchema = z
    .object({

        originalUrl: originalUrlSchema.optional(),

        title: z
            .string()
            .trim()
            .min(1)
            .max(255)
            .nullable()
            .optional(),

        expiresAt: expiresAtSchema
            .nullable()
            .optional(),

        isActive: z.boolean().optional(),

        password: z
            .string()
            .min(4, "Password must be at least 4 characters")
            .max(100)
            .nullable()
            .optional(),

    })
    .refine(
        (data) => Object.keys(data).length > 0,
        "At least one field must be provided",
    );

export type UpdateUrlInput = z.infer<
    typeof updateUrlSchema
>;
