/**
 * Short codes that would shadow a real route or a frontend page. Custom aliases
 * are checked against this list; generated codes skip any collision.
 */
export const RESERVED_SHORT_CODES = new Set([
    "api",
    "health",
    "auth",
    "urls",
    "users",
    "links",
    "analytics",
    "admin",
    "login",
    "register",
    "logout",
    "dashboard",
    "settings",
    "profile",
    "unlock",
    "preview",
    "assets",
    "static",
    "public",
    "favicon.ico",
    "robots.txt",
    "sitemap.xml",
    "about",
    "terms",
    "privacy",
    "support",
    "docs",
    "app",
    "www",
    "null",
    "undefined",
]);

export function isReservedShortCode(
    code: string,
): boolean {
    return RESERVED_SHORT_CODES.has(
        code.toLowerCase(),
    );
}
