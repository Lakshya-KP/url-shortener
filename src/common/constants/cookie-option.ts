import { CookieOptions } from "express";
import { env } from "../../config/env.js";

export const refreshTokenCookieOptions: CookieOptions = {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/auth",
};