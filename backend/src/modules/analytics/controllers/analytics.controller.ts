import { Request, Response } from "express";

import { analyticsService } from "../services/analytics.service.js";
import { urlService } from "../../urls/services/url.service.js";

import { asyncHandler } from "../../../common/utils/async-handler.js";
import { successResponse } from "../../../common/utils/api-response.js";
import { getIdParam } from "../../../common/utils/request-params.js";
import { getValidatedQuery } from "../../../common/middlewares/validate.middleware.js";

import type {
    BreakdownQuery,
    OverviewQuery,
    RecentClicksQuery,
    TimeseriesQuery,
} from "../validators/analytics-query.validator.js";

export class AnalyticsController {

    /**
     * Analytics are per-link data, so every handler re-checks ownership before
     * touching the click table.
     */
    private async assertAccess(
        req: Request,
    ): Promise<number> {

        const id = getIdParam(req);

        await urlService.getOwned(id, req.user!);

        return id;

    }

    summary = asyncHandler(
        async (
            req: Request,
            res: Response,
        ) => {

            const id = await this.assertAccess(req);

            const data =
                await analyticsService.summary(id);

            res.status(200).json(
                successResponse(
                    data,
                    "Analytics summary fetched",
                ),
            );

        },
    );

    timeseries = asyncHandler(
        async (
            req: Request,
            res: Response,
        ) => {

            const id = await this.assertAccess(req);

            const { range } =
                getValidatedQuery<TimeseriesQuery>(req);

            const data =
                await analyticsService.timeseries(
                    id,
                    range,
                );

            res.status(200).json(
                successResponse(
                    data,
                    "Analytics timeseries fetched",
                ),
            );

        },
    );

    breakdown = asyncHandler(
        async (
            req: Request,
            res: Response,
        ) => {

            const id = await this.assertAccess(req);

            const { by, limit } =
                getValidatedQuery<BreakdownQuery>(req);

            const data =
                await analyticsService.breakdown(
                    id,
                    by,
                    limit,
                );

            res.status(200).json(
                successResponse(
                    data,
                    "Analytics breakdown fetched",
                ),
            );

        },
    );

    recentClicks = asyncHandler(
        async (
            req: Request,
            res: Response,
        ) => {

            const id = await this.assertAccess(req);

            const { limit } =
                getValidatedQuery<RecentClicksQuery>(
                    req,
                );

            const data =
                await analyticsService.recentClicks(
                    id,
                    limit,
                );

            res.status(200).json(
                successResponse(
                    data,
                    "Recent clicks fetched",
                ),
            );

        },
    );

    overview = asyncHandler(
        async (
            req: Request,
            res: Response,
        ) => {

            const { range } =
                getValidatedQuery<OverviewQuery>(req);

            const data =
                await analyticsService.overview(
                    req.user!.id,
                    range,
                );

            res.status(200).json(
                successResponse(
                    data,
                    "Analytics overview fetched",
                ),
            );

        },
    );

}

export const analyticsController =
    new AnalyticsController();
