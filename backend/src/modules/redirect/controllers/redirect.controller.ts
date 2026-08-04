import { Request, Response } from "express";

import { env } from "../../../config/env.js";

import { urlService } from "../../urls/services/url.service.js";
import { analyticsService } from "../../analytics/services/analytics.service.js";

import { asyncHandler } from "../../../common/utils/async-handler.js";
import { successResponse } from "../../../common/utils/api-response.js";
import { NotFoundError } from "../../../common/errors/NotFoundError.js";

const SHORT_CODE_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

export class RedirectController {

    private readShortCode(req: Request): string {

        const raw = req.params.shortCode;

        const shortCode = Array.isArray(raw)
            ? ""
            : raw ?? "";

        // Anything that could not have been issued is a miss, not a lookup.
        if (!SHORT_CODE_PATTERN.test(shortCode)) {
            throw new NotFoundError(
                "Short link not found",
            );
        }

        return shortCode;

    }

    /**
     * Analytics must never delay or fail a redirect, so the write is detached
     * and only logged on failure.
     */
    private recordClick(
        urlId: number,
        req: Request,
    ): void {

        void analyticsService
            .recordClick(urlId, req)
            .catch((error) => {
                console.error(
                    "Failed to record click",
                    error,
                );
            });

    }

    private unlockPageUrl(shortCode: string): string {
        return `${env.CORS_ORIGIN.replace(/\/+$/, "")}/unlock/${shortCode}`;
    }

    redirect = asyncHandler(
        async (
            req: Request,
            res: Response,
        ) => {

            const shortCode =
                this.readShortCode(req);

            const url =
                await urlService.resolveForVisit(
                    shortCode,
                );

            // 302, never 301: a permanently cached redirect would bypass both
            // analytics and any later edit to the target.
            res.set(
                "Cache-Control",
                "no-store, no-cache, must-revalidate",
            );

            if (url.passwordHash) {
                res.redirect(
                    302,
                    this.unlockPageUrl(shortCode),
                );
                return;
            }

            this.recordClick(url.id, req);

            res.redirect(302, url.originalUrl);

        },
    );

    /**
     * Lets the frontend render a link's details without consuming a click.
     */
    preview = asyncHandler(
        async (
            req: Request,
            res: Response,
        ) => {

            const shortCode =
                this.readShortCode(req);

            const url =
                await urlService.resolveForVisit(
                    shortCode,
                );

            const requiresPassword =
                url.passwordHash !== null;

            res.status(200).json(
                successResponse(
                    {
                        shortCode: url.shortCode,
                        title: url.title,
                        requiresPassword,
                        // The target stays hidden until the password is given.
                        originalUrl: requiresPassword
                            ? null
                            : url.originalUrl,
                        createdAt: url.createdAt,
                        expiresAt: url.expiresAt,
                    },
                    "Link preview fetched",
                ),
            );

        },
    );

    unlock = asyncHandler(
        async (
            req: Request,
            res: Response,
        ) => {

            const shortCode =
                this.readShortCode(req);

            const url =
                await urlService.resolveForVisit(
                    shortCode,
                );

            await urlService.verifyPassword(
                url,
                req.body.password,
            );

            this.recordClick(url.id, req);

            res.status(200).json(
                successResponse(
                    {
                        shortCode: url.shortCode,
                        originalUrl: url.originalUrl,
                    },
                    "Link unlocked",
                ),
            );

        },
    );

}

export const redirectController =
    new RedirectController();
