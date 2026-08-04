const ALLOWED_PROTOCOLS = new Set([
    "http:",
    "https:",
]);

const BLOCKED_HOSTNAMES = new Set([
    "localhost",
    "127.0.0.1",
    "0.0.0.0",
    "::1",
    "[::1]",
    // Cloud instance metadata endpoints
    "169.254.169.254",
    "metadata.google.internal",
]);

const PRIVATE_IPV4 =
    /^(10\.|127\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/;

/**
 * Rejects anything that is not a plain http(s) link. Without this, a stored
 * `javascript:` or `data:` target becomes an XSS payload the moment the
 * frontend renders it as an anchor.
 */
export function hasAllowedProtocol(
    value: string,
): boolean {

    try {
        const url = new URL(value);
        return ALLOWED_PROTOCOLS.has(url.protocol);
    } catch {
        return false;
    }

}

/**
 * Blocks loopback, link-local and RFC1918 literals so the shortener cannot be
 * pointed at infrastructure that is only reachable from the server.
 *
 * This only inspects the literal hostname — a public name that resolves to a
 * private address still gets through. Egress filtering is the real defence;
 * this just closes the trivial case.
 */
export function isInternalTarget(
    value: string,
): boolean {

    let url: URL;

    try {
        url = new URL(value);
    } catch {
        return false;
    }

    const hostname = url.hostname.toLowerCase();

    if (BLOCKED_HOSTNAMES.has(hostname)) {
        return true;
    }

    if (hostname.endsWith(".localhost")) {
        return true;
    }

    if (PRIVATE_IPV4.test(hostname)) {
        return true;
    }

    return false;

}
