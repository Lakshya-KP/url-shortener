import { env } from "../../config/env.js";

interface UrlRecord {
    id: number;
    shortCode: string;
    originalUrl: string;
    title: string | null;
    passwordHash: string | null;
    expiresAt: Date | null;
    isActive: boolean;
    clickCount: number;
    lastClickedAt: Date | null;
    userId: number;
    createdAt: Date;
    updatedAt: Date;
}

export function buildShortUrl(
    shortCode: string,
): string {
    return `${env.BASE_URL.replace(/\/+$/, "")}/${shortCode}`;
}

export function isExpired(
    expiresAt: Date | null,
): boolean {
    return (
        expiresAt !== null &&
        expiresAt.getTime() <= Date.now()
    );
}

/**
 * Never return passwordHash to a client — expose only whether one is set.
 */
export function toUrlResponse(url: UrlRecord) {

    const { passwordHash, ...rest } = url;

    return {
        ...rest,
        shortUrl: buildShortUrl(url.shortCode),
        hasPassword: passwordHash !== null,
        isExpired: isExpired(url.expiresAt),
    };

}
