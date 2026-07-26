import { NextFunction, Request, Response } from "express";
import { authService } from "../services/auth.service.js";
import { successResponse } from "../../../common/utils/api-response.js";

export class AuthController {
    register = async (req: Request, res: Response, next: NextFunction) => {
        try {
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
        } catch (error) {
            next(error);
        }
    }

    login = async (req: Request, res: Response, next: NextFunction) => {
        try {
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
        } catch (error) {
            next(error);
        }
    }
}

export const authController = new AuthController();