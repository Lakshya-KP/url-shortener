import rateLimit, { Options, ipKeyGenerator } from "express-rate-limit";
import { Request, Response } from "express";

import { errorResponse } from "../utils/api-response.js";

function buildLimiter(
    windowMs: number,
    limit: number,
    message: string,
    keyGenerator?: (req: Request) => string,
) {
    return rateLimit({
        windowMs,
        limit,
        standardHeaders: "draft-7",
        legacyHeaders: false,
        ...(keyGenerator ? { keyGenerator } : {}),
        handler: (
            req: Request,
            res: Response,
            _next: unknown,
            _options: Options,
        ) => {
            res.status(429).json(
                errorResponse(message),
            );
        },
    });
}

/**
 * Keys credential attempts on IP *and* the account being targeted.
 *
 * Behind a proxy that collapses many users onto one address, a plain per-IP
 * counter would let one person's failed logins lock out everybody else. Pairing
 * the address with the email keeps the brute-force ceiling per account while
 * leaving unrelated users unaffected.
 *
 * ipKeyGenerator normalises IPv6 to its /64 prefix, so a client cannot sidestep
 * the limit by walking through addresses it already controls.
 */
function credentialKey(req: Request): string {
    const email =
        typeof req.body?.email === "string"
            ? req.body.email.toLowerCase()
            : "unknown";

    return `${ipKeyGenerator(req.ip ?? "")}:${email}`;
}

/**
 * Credential endpoints — deliberately tight.
 */
export const authLimiter = buildLimiter(
    15 * 60 * 1000,
    20,
    "Too many attempts, please try again later",
    credentialKey,
);

/**
 * Link creation is the expensive, abusable operation.
 */
export const createUrlLimiter = buildLimiter(
    60 * 60 * 1000,
    100,
    "Link creation limit reached, please try again later",
);

/**
 * Guessing a password-protected link's password. Keyed per IP and per link, so
 * one visitor hammering a link cannot lock other visitors out of it.
 */
export const unlockLimiter = buildLimiter(
    15 * 60 * 1000,
    10,
    "Too many unlock attempts, please try again later",
    (req) =>
        `${ipKeyGenerator(req.ip ?? "")}:${req.params.shortCode ?? ""}`,
);

/**
 * Broad backstop for the rest of the API.
 */
export const apiLimiter = buildLimiter(
    15 * 60 * 1000,
    1000,
    "Too many requests, please try again later",
);
