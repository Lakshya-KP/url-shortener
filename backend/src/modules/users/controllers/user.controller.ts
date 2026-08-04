import { Request, Response } from "express";

import { userService } from "../services/user.service.js";

import { asyncHandler } from "../../../common/utils/async-handler.js";
import { successResponse } from "../../../common/utils/api-response.js";
import { toUserResponse } from "../../../common/mappers/user.mapper.js";
import { getIdParam } from "../../../common/utils/request-params.js";
import { getValidatedQuery } from "../../../common/middlewares/validate.middleware.js";
import { refreshTokenCookieOptions } from "../../../common/constants/cookie-option.js";

import { BadRequestError } from "../../../common/errors/BadRequestError.js";

import type { ListUsersQuery } from "../validators/list-users.validator.js";

export class UserController {

    me = asyncHandler(
        async (
            req: Request,
            res: Response,
        ) => {

            const user =
                await userService.getByIdOrFail(
                    req.user!.id,
                );

            res.status(200).json(
                successResponse(
                    toUserResponse(user),
                    "Profile fetched",
                ),
            );

        },
    );

    updateMe = asyncHandler(
        async (
            req: Request,
            res: Response,
        ) => {

            const user =
                await userService.updateProfile(
                    req.user!.id,
                    req.body,
                );

            res.status(200).json(
                successResponse(
                    toUserResponse(user),
                    "Profile updated",
                ),
            );

        },
    );

    changePassword = asyncHandler(
        async (
            req: Request,
            res: Response,
        ) => {

            const {
                currentPassword,
                newPassword,
            } = req.body;

            await userService.changePassword(
                req.user!.id,
                currentPassword,
                newPassword,
            );

            // Every session was just revoked, including this one.
            res.clearCookie(
                "refreshToken",
                refreshTokenCookieOptions,
            );

            res.status(200).json(
                successResponse(
                    null,
                    "Password changed, please sign in again",
                ),
            );

        },
    );

    deleteMe = asyncHandler(
        async (
            req: Request,
            res: Response,
        ) => {

            await userService.deleteAccount(
                req.user!.id,
            );

            res.clearCookie(
                "refreshToken",
                refreshTokenCookieOptions,
            );

            res.status(200).json(
                successResponse(
                    null,
                    "Account deleted",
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
                getValidatedQuery<ListUsersQuery>(req);

            const { items, meta } =
                await userService.list(query);

            res.status(200).json({
                ...successResponse(
                    items.map(toUserResponse),
                    "Users fetched",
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

            const user =
                await userService.getByIdOrFail(
                    getIdParam(req),
                );

            res.status(200).json(
                successResponse(
                    toUserResponse(user),
                    "User fetched",
                ),
            );

        },
    );

    updateRole = asyncHandler(
        async (
            req: Request,
            res: Response,
        ) => {

            const id = getIdParam(req);

            // Guards against an admin locking themselves out of the console.
            if (id === req.user!.id) {
                throw new BadRequestError(
                    "You cannot change your own role",
                );
            }

            const user = await userService.updateRole(
                id,
                req.body.role,
            );

            res.status(200).json(
                successResponse(
                    toUserResponse(user),
                    "Role updated",
                ),
            );

        },
    );

    remove = asyncHandler(
        async (
            req: Request,
            res: Response,
        ) => {

            const id = getIdParam(req);

            if (id === req.user!.id) {
                throw new BadRequestError(
                    "Use DELETE /users/me to delete your own account",
                );
            }

            await userService.deleteAccount(id);

            res.status(200).json(
                successResponse(
                    null,
                    "User deleted",
                ),
            );

        },
    );

}

export const userController = new UserController();
