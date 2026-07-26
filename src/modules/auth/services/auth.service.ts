import { userService } from "../../users/services/user.service.js";
import { passwordService } from "../../../common/services/password.service.js";
import { tokenService } from "./token.service.js";

import { UnauthorizedError } from "../../../common/errors/UnauthorizedError.js";
import { toUserResponse } from "../../../common/mappers/user.mapper.js";

export class AuthService {

    async register(
        name: string,
        email: string,
        password: string,
    ) {

        const user = await userService.create(
            name,
            email,
            password,
        );

        const tokens = await tokenService.generateTokens({
            id: user.id,
            email: user.email,
            role: user.role,
        });

        return {
            user: toUserResponse(user),
            ...tokens,
        };

    }

    async login(
        email: string,
        password: string,
    ) {

        const user =
            await userService.findByEmail(email);

        if (!user) {
            throw new UnauthorizedError(
                "Invalid credentials",
            );
        }

        const passwordMatches =
            await passwordService.compare(
                password,
                user.password,
            );

        if (!passwordMatches) {
            throw new UnauthorizedError(
                "Invalid credentials",
            );
        }

        const tokens =
            await tokenService.generateTokens({
                id: user.id,
                email: user.email,
                role: user.role,
            });

        const { password: _, ...safeUser } = user;

        return {
            user: toUserResponse(user),
            ...tokens,
        };

    }

    async refresh(
        refreshToken: string,
    ) {

        const payload =
            await tokenService.verifyRefreshToken(
                refreshToken,
            );

        const user =
            await userService.findById(
                payload.id,
            );

        if (!user) {
            throw new UnauthorizedError(
                "User not found",
            );
        }

        await tokenService.deleteRefreshToken(
            refreshToken,
        );

        const tokens =
            await tokenService.generateTokens({
                id: user.id,
                email: user.email,
                role: user.role,
            });

        return tokens;

    }

    async logout(
        refreshToken: string,
    ) {

        await tokenService.deleteRefreshToken(
            refreshToken,
        );

    }

    async logoutAll(
        userId: number,
    ) {

        await tokenService.deleteAllRefreshTokens(
            userId,
        );

    }

}

export const authService =
    new AuthService();