import { Request } from "express";

import { prisma } from "../../../config/prisma.js";

import {
    clickRepository,
    type BreakdownDimension,
    type Granularity,
} from "../repositories/click.repository.js";
import { urlRepository } from "../../urls/repositories/url.repository.js";

import { visitorContextService } from "./visitor-context.service.js";

import { toUrlResponse } from "../../../common/mappers/url.mapper.js";

export type AnalyticsRange =
    | "24h"
    | "7d"
    | "30d"
    | "90d"
    | "all";

interface RangeSpec {
    since: Date;
    granularity: Granularity;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export class AnalyticsService {

    private resolveRange(
        range: AnalyticsRange,
    ): RangeSpec {

        const now = Date.now();

        switch (range) {
            case "24h":
                return {
                    since: new Date(now - DAY_MS),
                    granularity: "hour",
                };
            case "7d":
                return {
                    since: new Date(now - 7 * DAY_MS),
                    granularity: "day",
                };
            case "30d":
                return {
                    since: new Date(now - 30 * DAY_MS),
                    granularity: "day",
                };
            case "90d":
                return {
                    since: new Date(now - 90 * DAY_MS),
                    granularity: "day",
                };
            case "all":
                return {
                    since: new Date(0),
                    granularity: "day",
                };
        }

    }

    /**
     * Charts should show zeroes for quiet periods rather than skipping them, so
     * every bucket in the window is materialised.
     */
    private fillBuckets(
        rows: {
            bucket: string;
            clicks: number;
            uniqueClicks: number;
        }[],
        since: Date,
        granularity: Granularity,
    ) {

        if (granularity === "day" && since.getTime() === 0) {
            return rows;
        }

        const byBucket = new Map(
            rows.map((row) => [row.bucket, row]),
        );

        const stepMs =
            granularity === "hour"
                ? 60 * 60 * 1000
                : DAY_MS;

        const filled: typeof rows = [];

        const cursor = new Date(since);

        // UTC, to match formatBucket — see the note there.
        if (granularity === "hour") {
            cursor.setUTCMinutes(0, 0, 0);
        } else {
            cursor.setUTCHours(0, 0, 0, 0);
        }

        const end = Date.now();

        for (
            let time = cursor.getTime();
            time <= end;
            time += stepMs
        ) {

            const bucket = this.formatBucket(
                new Date(time),
                granularity,
            );

            filled.push(
                byBucket.get(bucket) ?? {
                    bucket,
                    clicks: 0,
                    uniqueClicks: 0,
                },
            );

        }

        return filled;

    }

    /**
     * Mirrors the to_char() output in ClickRepository.
     *
     * Must be UTC. Prisma stores DateTime as timestamp(3) holding UTC, and
     * to_char formats that stored value verbatim — so a local-time reader here
     * would generate bucket keys that never match the ones coming back from the
     * database, and every real click would be silently replaced by a zero.
     * Invisible on a UTC server, wrong everywhere else.
     */
    private formatBucket(
        date: Date,
        granularity: Granularity,
    ): string {

        const pad = (value: number) =>
            String(value).padStart(2, "0");

        const day = [
            date.getUTCFullYear(),
            pad(date.getUTCMonth() + 1),
            pad(date.getUTCDate()),
        ].join("-");

        return granularity === "hour"
            ? `${day} ${pad(date.getUTCHours())}:00:00`
            : day;

    }

    /**
     * Called on every resolved redirect. Deliberately awaited by nobody on the
     * redirect path — a failed analytics write must not cost the visitor their
     * redirect.
     */
    async recordClick(
        urlId: number,
        req: Request,
    ): Promise<void> {

        const context = visitorContextService.build(req);

        const clickedAt = new Date();

        await prisma.$transaction([
            prisma.click.create({
                data: {
                    urlId,
                    ...context,
                },
            }),
            prisma.url.update({
                where: { id: urlId },
                data: {
                    clickCount: { increment: 1 },
                    lastClickedAt: clickedAt,
                },
            }),
        ]);

    }

    async summary(urlId: number) {

        const now = new Date();

        const [
            url,
            totalClicks,
            uniqueVisitors,
            last24h,
            last7d,
            last30d,
        ] = await Promise.all([
            urlRepository.findById(prisma, urlId),
            clickRepository.count(prisma, { urlId }),
            clickRepository.countUniqueByUrl(
                prisma,
                urlId,
            ),
            clickRepository.count(prisma, {
                urlId,
                createdAt: {
                    gte: new Date(
                        now.getTime() - DAY_MS,
                    ),
                },
            }),
            clickRepository.count(prisma, {
                urlId,
                createdAt: {
                    gte: new Date(
                        now.getTime() - 7 * DAY_MS,
                    ),
                },
            }),
            clickRepository.count(prisma, {
                urlId,
                createdAt: {
                    gte: new Date(
                        now.getTime() - 30 * DAY_MS,
                    ),
                },
            }),
        ]);

        return {
            url: url ? toUrlResponse(url) : null,
            totalClicks,
            uniqueVisitors,
            last24h,
            last7d,
            last30d,
            lastClickedAt: url?.lastClickedAt ?? null,
        };

    }

    async timeseries(
        urlId: number,
        range: AnalyticsRange,
    ) {

        const { since, granularity } =
            this.resolveRange(range);

        const rows =
            await clickRepository.timeseriesByUrl(
                prisma,
                urlId,
                since,
                granularity,
            );

        return {
            range,
            granularity,
            points: this.fillBuckets(
                rows,
                since,
                granularity,
            ),
        };

    }

    async breakdown(
        urlId: number,
        dimension: BreakdownDimension,
        limit: number,
    ) {

        const items =
            await clickRepository.breakdownByUrl(
                prisma,
                urlId,
                dimension,
                limit,
            );

        return {
            dimension,
            items,
        };

    }

    async recentClicks(
        urlId: number,
        limit: number,
    ) {
        return clickRepository.recentByUrl(
            prisma,
            urlId,
            limit,
        );
    }

    async overview(
        userId: number,
        range: AnalyticsRange,
    ) {

        const { since, granularity } =
            this.resolveRange(range);

        const now = new Date();

        const [
            aggregate,
            activeLinks,
            uniqueVisitors,
            topLinks,
            series,
            countries,
            devices,
            referrers,
        ] = await Promise.all([
            urlRepository.aggregateForUser(
                prisma,
                userId,
            ),
            urlRepository.countActiveForUser(
                prisma,
                userId,
                now,
            ),
            clickRepository.countUniqueByUser(
                prisma,
                userId,
            ),
            urlRepository.findTopForUser(
                prisma,
                userId,
                5,
            ),
            clickRepository.timeseriesByUser(
                prisma,
                userId,
                since,
                granularity,
            ),
            clickRepository.breakdownByUser(
                prisma,
                userId,
                "country",
                10,
            ),
            clickRepository.breakdownByUser(
                prisma,
                userId,
                "device",
                10,
            ),
            clickRepository.breakdownByUser(
                prisma,
                userId,
                "referrer",
                10,
            ),
        ]);

        return {
            totals: {
                links: aggregate._count._all,
                activeLinks,
                totalClicks:
                    aggregate._sum.clickCount ?? 0,
                uniqueVisitors,
            },
            topLinks: topLinks.map(toUrlResponse),
            timeseries: {
                range,
                granularity,
                points: this.fillBuckets(
                    series,
                    since,
                    granularity,
                ),
            },
            countries,
            devices,
            referrers,
        };

    }

}

export const analyticsService =
    new AnalyticsService();
