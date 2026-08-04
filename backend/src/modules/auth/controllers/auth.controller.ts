import { Request, Response } from "express";

import { authService } from "../services/auth.service.js";

import { asyncHandler } from "../../../common/utils/async-handler.js";
import { successResponse } from "../../../common/utils/api-response.js";

import { UnauthorizedError } from "../../../common/errors/UnauthorizedError.js";
import { refreshTokenCookieOptions } from "../../../common/constants/cookie-option.js";



export class AuthController {

    private setRefreshTokenCookie(
        res: Response,
        token: string,
    ) {
        res.cookie(
            "refreshToken",
            token,
            refreshTokenCookieOptions,
        );
    }

    register = asyncHandler(
        async (
            req: Request,
            res: Response,
        ) => {

            const {
                name,
                email,
                password,
            } = req.body;

            const result =
                await authService.register(
                    name,
                    email,
                    password,
                );

            this.setRefreshTokenCookie(
                res,
                result.refreshToken,
            );

            res.status(201).json(
                successResponse(
                    {
                        user: result.user,
                        accessToken: result.accessToken,
                    },
                    "User registered successfully",
                ),
            );

        },
    );

    login = asyncHandler(
        async (
            req: Request,
            res: Response,
        ) => {

            const {
                email,
                password,
            } = req.body;

            const result =
                await authService.login(
                    email,
                    password,
                );

            this.setRefreshTokenCookie(
                res,
                result.refreshToken,
            );

            res.status(200).json(
                successResponse(
                    {
                        user: result.user,
                        accessToken: result.accessToken,
                    },
                    "Login successful",
                ),
            );

        },
    );

    refresh = asyncHandler(
        async (
            req: Request,
            res: Response,
        ) => {

            const refreshToken =
                req.cookies.refreshToken;

            if (!refreshToken) {
                throw new UnauthorizedError(
                    "Refresh token missing",
                );
            }

            const tokens =
                await authService.refresh(
                    refreshToken,
                );

            this.setRefreshTokenCookie(
                res,
                tokens.refreshToken,
            );

            res.status(200).json(
                successResponse(
                    {
                        accessToken:
                            tokens.accessToken,
                    },
                    "Token refreshed",
                ),
            );

        },
    );

    logout = asyncHandler(
        async (
            req: Request,
            res: Response,
        ) => {

            const refreshToken =
                req.cookies.refreshToken;

            if (refreshToken) {
                await authService.logout(
                    refreshToken,
                );
            }

            res.clearCookie(
                "refreshToken",
                refreshTokenCookieOptions,
            );

            res.status(200).json(
                successResponse(
                    null,
                    "Logged out successfully",
                ),
            );

        },
    );

    logoutAll = asyncHandler(
        async (
            req: Request,
            res: Response,
        ) => {

            await authService.logoutAll(
                req.user!.id,
            );

            res.clearCookie(
                "refreshToken",
                refreshTokenCookieOptions,
            );

            res.status(200).json(
                successResponse(
                    null,
                    "Logged out from all devices",
                ),
            );

        },
    );

}

export const authController =
    new AuthController();