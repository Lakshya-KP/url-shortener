import { Request, Response } from "express";
import { authService } from "../services/auth.service.js";
import { successResponse } from "../../../common/utils/api-response.js";
import { asyncHandler } from "../../../common/utils/async-handler.js";

export class AuthController {
    register = asyncHandler(async (req: Request, res: Response) => {
        const { name, email, password } = req.body;
        const result = await authService.register(name, email, password);
        res.cookie("refreshToken", result.refreshToken,
            {
                httpOnly: true,
                secure: false,
                sameSite: "lax",
                maxAge: 7 * 24 * 60 * 60 * 1000,
            }
        )

        res.status(201).json(
            successResponse(
                {
                    user: result.user,
                    accessToken: result.accessToken
                },
                "User registered successfully"
            )
        )
    })

    login = asyncHandler(async (req: Request, res: Response) => {
        const { email, password } = req.body;
        const result = await authService.login(email, password);
        res.cookie("refreshToken", result.refreshToken,
            {
                httpOnly: true,
                secure: false,
                sameSite: "lax",
                maxAge: 7 * 24 * 60 * 60 * 1000
            }
        )
        res.status(201).json(
            successResponse(
                {
                    user: result.user,
                    accessToken: result.accessToken
                },
                "Login Successful"
            )
        )
    })
}

export const authController = new AuthController();