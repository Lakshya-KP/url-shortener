import { CookieOptions } from "express";
import { env } from "../../config/env.js";
import { API_PREFIX } from "./api.js";

/**
 * Scoped to the auth routes so the refresh token is not attached to every
 * request. Must track the mount path — a stale path silently breaks refresh.
 *
 * `lax` is safe across localhost:4200 and localhost:3000 because SameSite
 * ignores the port; only CORS needs the explicit credentials allowance.
 */
export const refreshTokenCookieOptions: CookieOptions = {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: `${API_PREFIX}/auth`,
};
