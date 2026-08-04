import { Request } from "express";
import { UAParser } from "ua-parser-js";
import geoip from "geoip-lite";
import { DeviceType } from "@prisma/client";

import { env } from "../../../config/env.js";
import { hashService } from "../../../common/services/hash.service.js";

export interface VisitorContext {
    ipHash: string | null;
    country: string | null;
    region: string | null;
    city: string | null;
    referrer: string | null;
    referrerHost: string | null;
    userAgent: string | null;
    browser: string | null;
    os: string | null;
    deviceType: DeviceType;
}

const BOT_PATTERN =
    /bot|crawl|spider|slurp|facebookexternalhit|preview|curl|wget|python-requests|axios|postman|headless/i;

export class VisitorContextService {

    /**
     * IPv4-mapped IPv6 (::ffff:1.2.3.4) is what Node reports for IPv4 clients
     * on a dual-stack socket; geoip needs the bare address.
     */
    private normaliseIp(ip: string | undefined): string | null {

        if (!ip) {
            return null;
        }

        return ip.startsWith("::ffff:")
            ? ip.slice(7)
            : ip;

    }

    private toDeviceType(
        uaDeviceType: string | undefined,
        userAgent: string | null,
    ): DeviceType {

        if (userAgent && BOT_PATTERN.test(userAgent)) {
            return DeviceType.BOT;
        }

        switch (uaDeviceType) {
            case "mobile":
            case "wearable":
                return DeviceType.MOBILE;
            case "tablet":
                return DeviceType.TABLET;
            case "console":
            case "smarttv":
            case "embedded":
                return DeviceType.DESKTOP;
            case undefined:
                // ua-parser leaves device.type unset for desktop browsers.
                return userAgent
                    ? DeviceType.DESKTOP
                    : DeviceType.UNKNOWN;
            default:
                return DeviceType.UNKNOWN;
        }

    }

    private toReferrerHost(
        referrer: string | null,
    ): string | null {

        if (!referrer) {
            return null;
        }

        try {
            return new URL(referrer).hostname || null;
        } catch {
            return null;
        }

    }

    build(req: Request): VisitorContext {

        const ip = this.normaliseIp(req.ip);

        const userAgent =
            req.headers["user-agent"]?.slice(0, 512) ??
            null;

        const referrer =
            req.headers.referer?.slice(0, 512) ?? null;

        const parsed = new UAParser(
            userAgent ?? undefined,
        ).getResult();

        // Private and loopback addresses simply return null here.
        const geo = ip ? geoip.lookup(ip) : null;

        return {
            ipHash: ip
                ? hashService.sha256WithSalt(
                      ip,
                      env.CLICK_HASH_SALT,
                  )
                : null,
            country: geo?.country ?? null,
            region: geo?.region || null,
            city: geo?.city || null,
            referrer,
            referrerHost:
                this.toReferrerHost(referrer),
            userAgent,
            browser: parsed.browser.name ?? null,
            os: parsed.os.name ?? null,
            deviceType: this.toDeviceType(
                parsed.device.type,
                userAgent,
            ),
        };

    }

}

export const visitorContextService =
    new VisitorContextService();
