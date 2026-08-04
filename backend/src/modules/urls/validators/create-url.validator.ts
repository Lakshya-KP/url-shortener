import { z } from "zod";

import { env } from "../../../config/env.js";
import {
    hasAllowedProtocol,
    isInternalTarget,
} from "../../../common/utils/url-safety.js";
import { isReservedShortCode } from "../../../common/constants/reserved-codes.js";

export const originalUrlSchema = z
    .url("Invalid URL")
    .max(2048, "URL must be at most 2048 characters")
    .refine(
        hasAllowedProtocol,
        "Only http and https URLs are allowed",
    )
    .refine(
        (value) =>
            // Local targets stay usable while developing.
            env.NODE_ENV !== "production" ||
            !isInternalTarget(value),
        "This URL points to a private or internal address",
    );

export const customAliasSchema = z
    .string()
    .trim()
    .min(4, "Alias must be at least 4 characters")
    .max(32, "Alias must be at most 32 characters")
    .regex(
        /^[a-zA-Z0-9_-]+$/,
        "Alias may only contain letters, numbers, hyphens and underscores",
    )
    .refine(
        (value) => !isReservedShortCode(value),
        "This alias is reserved",
    );

export const expiresAtSchema = z
    .coerce
    .date("Invalid expiry date")
    .refine(
        (value) => value.getTime() > Date.now(),
        "Expiry date must be in the future",
    );

export const createUrlSchema = z.object({

    originalUrl: originalUrlSchema,

    title: z
        .string()
        .trim()
        .min(1)
        .max(255)
        .optional(),

    customAlias: customAliasSchema.optional(),

    expiresAt: expiresAtSchema.optional(),

    password: z
        .string()
        .min(4, "Password must be at least 4 characters")
        .max(100)
        .optional(),

});

export type CreateUrlInput = z.infer<
    typeof createUrlSchema
>;
