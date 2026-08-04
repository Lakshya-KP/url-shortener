import { DeviceType, Prisma } from "@prisma/client";

import { PrismaExecutor } from "../../../common/types/prisma-executor.js";

export interface CreateClickData {
    urlId: number;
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

/**
 * Columns a breakdown may group on. Values are interpolated as SQL identifiers,
 * so this whitelist is what keeps the endpoint from being an injection point.
 */
export const BREAKDOWN_COLUMNS = {
    country: "country",
    device: "deviceType",
    browser: "browser",
    os: "os",
    referrer: "referrerHost",
} as const;

export type BreakdownDimension =
    keyof typeof BREAKDOWN_COLUMNS;

export type Granularity = "hour" | "day";

interface RawBucket {
    bucket: string;
    clicks: bigint | number;
    uniqueClicks: bigint | number;
}

interface RawBreakdown {
    value: string | null;
    clicks: bigint | number;
}

const BUCKET_FORMAT: Record<Granularity, string> = {
    hour: "%Y-%m-%d %H:00:00",
    day: "%Y-%m-%d",
};

export class ClickRepository {

    async create(
        db: PrismaExecutor,
        data: CreateClickData,
    ) {
        return db.click.create({ data });
    }

    async count(
        db: PrismaExecutor,
        where: Prisma.ClickWhereInput,
    ) {
        return db.click.count({ where });
    }

    async countUniqueByUrl(
        db: PrismaExecutor,
        urlId: number,
        since?: Date,
    ): Promise<number> {

        const rows = await db.$queryRaw<
            { uniqueVisitors: bigint | number }[]
        >`
            SELECT COUNT(DISTINCT ipHash) AS uniqueVisitors
            FROM \`Click\`
            WHERE urlId = ${urlId}
              AND ipHash IS NOT NULL
              ${
                  since
                      ? Prisma.sql`AND createdAt >= ${since}`
                      : Prisma.empty
              }
        `;

        return Number(rows[0]?.uniqueVisitors ?? 0);

    }

    async timeseriesByUrl(
        db: PrismaExecutor,
        urlId: number,
        since: Date,
        granularity: Granularity,
    ) {

        const format = BUCKET_FORMAT[granularity];

        const rows = await db.$queryRaw<RawBucket[]>`
            SELECT
                DATE_FORMAT(createdAt, ${format}) AS bucket,
                COUNT(*) AS clicks,
                COUNT(DISTINCT ipHash) AS uniqueClicks
            FROM \`Click\`
            WHERE urlId = ${urlId}
              AND createdAt >= ${since}
            GROUP BY bucket
            ORDER BY bucket ASC
        `;

        return rows.map(toBucket);

    }

    async timeseriesByUser(
        db: PrismaExecutor,
        userId: number,
        since: Date,
        granularity: Granularity,
    ) {

        const format = BUCKET_FORMAT[granularity];

        const rows = await db.$queryRaw<RawBucket[]>`
            SELECT
                DATE_FORMAT(c.createdAt, ${format}) AS bucket,
                COUNT(*) AS clicks,
                COUNT(DISTINCT c.ipHash) AS uniqueClicks
            FROM \`Click\` c
            INNER JOIN \`Url\` u ON u.id = c.urlId
            WHERE u.userId = ${userId}
              AND c.createdAt >= ${since}
            GROUP BY bucket
            ORDER BY bucket ASC
        `;

        return rows.map(toBucket);

    }

    async breakdownByUrl(
        db: PrismaExecutor,
        urlId: number,
        dimension: BreakdownDimension,
        limit: number,
    ) {

        const column = Prisma.raw(
            BREAKDOWN_COLUMNS[dimension],
        );

        const rows = await db.$queryRaw<RawBreakdown[]>`
            SELECT
                ${column} AS value,
                COUNT(*) AS clicks
            FROM \`Click\`
            WHERE urlId = ${urlId}
            GROUP BY ${column}
            ORDER BY clicks DESC
            LIMIT ${limit}
        `;

        return rows.map((row) => ({
            value: row.value ?? "unknown",
            clicks: Number(row.clicks),
        }));

    }

    async breakdownByUser(
        db: PrismaExecutor,
        userId: number,
        dimension: BreakdownDimension,
        limit: number,
    ) {

        const column = Prisma.raw(
            `c.${BREAKDOWN_COLUMNS[dimension]}`,
        );

        const rows = await db.$queryRaw<RawBreakdown[]>`
            SELECT
                ${column} AS value,
                COUNT(*) AS clicks
            FROM \`Click\` c
            INNER JOIN \`Url\` u ON u.id = c.urlId
            WHERE u.userId = ${userId}
            GROUP BY ${column}
            ORDER BY clicks DESC
            LIMIT ${limit}
        `;

        return rows.map((row) => ({
            value: row.value ?? "unknown",
            clicks: Number(row.clicks),
        }));

    }

    async recentByUrl(
        db: PrismaExecutor,
        urlId: number,
        take: number,
    ) {
        return db.click.findMany({
            where: { urlId },
            orderBy: { createdAt: "desc" },
            take,
            select: {
                id: true,
                country: true,
                city: true,
                browser: true,
                os: true,
                deviceType: true,
                referrerHost: true,
                createdAt: true,
            },
        });
    }

    async countUniqueByUser(
        db: PrismaExecutor,
        userId: number,
    ): Promise<number> {

        const rows = await db.$queryRaw<
            { uniqueVisitors: bigint | number }[]
        >`
            SELECT COUNT(DISTINCT c.ipHash) AS uniqueVisitors
            FROM \`Click\` c
            INNER JOIN \`Url\` u ON u.id = c.urlId
            WHERE u.userId = ${userId}
              AND c.ipHash IS NOT NULL
        `;

        return Number(rows[0]?.uniqueVisitors ?? 0);

    }

}

function toBucket(row: RawBucket) {
    return {
        bucket: row.bucket,
        clicks: Number(row.clicks),
        uniqueClicks: Number(row.uniqueClicks),
    };
}

export const clickRepository =
    new ClickRepository();
