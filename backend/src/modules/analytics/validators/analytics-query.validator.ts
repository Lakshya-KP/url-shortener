import { z } from "zod";

export const rangeSchema = z
    .enum(["24h", "7d", "30d", "90d", "all"])
    .default("7d");

export const timeseriesQuerySchema = z.object({
    range: rangeSchema,
});

export const overviewQuerySchema = z.object({
    range: rangeSchema,
});

export const breakdownQuerySchema = z.object({

    by: z
        .enum([
            "country",
            "device",
            "browser",
            "os",
            "referrer",
        ])
        .default("country"),

    limit: z.coerce
        .number()
        .int()
        .min(1)
        .max(50)
        .default(10),

});

export const recentClicksQuerySchema = z.object({
    limit: z.coerce
        .number()
        .int()
        .min(1)
        .max(100)
        .default(20),
});

export type TimeseriesQuery = z.infer<
    typeof timeseriesQuerySchema
>;

export type OverviewQuery = z.infer<
    typeof overviewQuerySchema
>;

export type BreakdownQuery = z.infer<
    typeof breakdownQuerySchema
>;

export type RecentClicksQuery = z.infer<
    typeof recentClicksQuerySchema
>;
