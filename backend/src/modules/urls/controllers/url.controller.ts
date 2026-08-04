import { Request, Response } from "express";

import { urlService } from "../services/url.service.js";

import { asyncHandler } from "../../../common/utils/async-handler.js";
import { successResponse } from "../../../common/utils/api-response.js";
import { getIdParam } from "../../../common/utils/request-params.js";
import { toUrlResponse } from "../../../common/mappers/url.mapper.js";
import { getValidatedQuery } from "../../../common/middlewares/validate.middleware.js";

import type {
    AliasAvailabilityQuery,
    ListUrlsQuery,
} from "../validators/list-urls.validator.js";

export class UrlController {

    create = asyncHandler(
        async (
            req: Request,
            res: Response,
        ) => {

            const url = await urlService.create(
                req.user!.id,
                req.body,
            );

            res.status(201).json(
                successResponse(
                    toUrlResponse(url),
                    "Short link created",
                ),
            );

        },
    );

    list = asyncHandler(
        async (
            req: Request,
            res: Response,
        ) => {

            const query =
                getValidatedQuery<ListUrlsQuery>(req);

            const { items, meta } =
                await urlService.list(
                    req.user!.id,
                    query,
                );

            res.status(200).json({
                ...successResponse(
                    items.map(toUrlResponse),
                    "Links fetched",
                ),
                meta,
            });

        },
    );

    getById = asyncHandler(
        async (
            req: Request,
            res: Response,
        ) => {

            const url = await urlService.getOwned(
                getIdParam(req),
                req.user!,
            );

            res.status(200).json(
                successResponse(
                    toUrlResponse(url),
                    "Link fetched",
                ),
            );

        },
    );

    update = asyncHandler(
        async (
            req: Request,
            res: Response,
        ) => {

            const url = await urlService.update(
                getIdParam(req),
                req.user!,
                req.body,
            );

            res.status(200).json(
                successResponse(
                    toUrlResponse(url),
                    "Link updated",
                ),
            );

        },
    );

    remove = asyncHandler(
        async (
            req: Request,
            res: Response,
        ) => {

            await urlService.remove(
                getIdParam(req),
                req.user!,
            );

            res.status(200).json(
                successResponse(
                    null,
                    "Link deleted",
                ),
            );

        },
    );

    checkAlias = asyncHandler(
        async (
            req: Request,
            res: Response,
        ) => {

            const { alias } =
                getValidatedQuery<AliasAvailabilityQuery>(
                    req,
                );

            const result =
                await urlService.isAliasAvailable(
                    alias,
                );

            res.status(200).json(
                successResponse(
                    result,
                    "Alias availability checked",
                ),
            );

        },
    );

}

export const urlController = new UrlController();
