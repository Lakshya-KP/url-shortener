import { NextFunction, Request, Response } from "express";
import { UnauthorizedError } from "../errors/UnauthorizedError.js";
import { jwtService } from "../services/jwt.service.js";
import { userService } from "../../modules/users/services/user.service.js";
import { asyncHandler } from "../utils/async-handler.js";

export const authenticate = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const authorization = req.headers.authorization;
    if (!authorization) {
        throw new UnauthorizedError("Missing authorization header")
    }

    const [schema, token] = authorization.split(" ");

    if (schema !== "Bearer" || !token) {
        throw new UnauthorizedError("Invalid authorization header")
    }

    const payload = jwtService.verifyAccessToken(token);
    const user = await userService.findById(payload.id)
    if (!user) {
        throw new UnauthorizedError("User Not Found")
    }

    req.user = {
        id: user.id,
        email: user.email,
        role: user.role
    };

    next();
})