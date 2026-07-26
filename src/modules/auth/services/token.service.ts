import { prisma } from "../../../config/prisma.js";
import { env } from "../../../config/env.js";

import { jwtService } from "../../../common/services/jwt.service.js";

import { refreshTokenRepository } from "../repositories/refresh-token.repository.js";

import { UnauthorizedError } from "../../../common/errors/UnauthorizedError.js";

import type {
    AccessTokenPayload,
    RefreshTokenPayload,
} from "../../../common/interfaces/jwt-payload.interface.js";

interface TokenPayload {
    id: number;
    email: string;
    role: "USER" | "ADMIN";
}

export class TokenService {

    async generateTokens(
        payload: TokenPayload,
    ) {

        const accessToken =
            jwtService.generateAccessToken({
                id: payload.id,
                email: payload.email,
                role: payload.role,
            });

        const refreshToken =
            jwtService.generateRefreshToken({
                id: payload.id,
            });

        await this.saveRefreshToken(
            refreshToken,
            payload.id,
        );

        return {
            accessToken,
            refreshToken,
        };

    }

    async saveRefreshToken(
        token: string,
        userId: number,
    ) {

        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7);

        await refreshTokenRepository.create(
            prisma,
            {
                token,
                userId,
                expiresAt,
            },
        );

    }

    async verifyRefreshToken(
        token: string,
    ): Promise<RefreshTokenPayload> {

        const payload =
            jwtService.verifyRefreshToken(token);

        const storedToken =
            await refreshTokenRepository.findByToken(
                prisma,
                token,
            );

        if (!storedToken) {
            throw new UnauthorizedError(
                "Invalid refresh token",
            );
        }

        if (storedToken.expiresAt < new Date()) {

            await this.deleteRefreshToken(token);

            throw new UnauthorizedError(
                "Refresh token expired",
            );

        }

        return payload;

    }

    async deleteRefreshToken(
        token: string,
    ) {

        const existing =
            await refreshTokenRepository.findByToken(
                prisma,
                token,
            );

        if (!existing) {
            return;
        }

        await refreshTokenRepository.deleteByToken(
            prisma,
            token,
        );

    }

    async deleteAllRefreshTokens(
        userId: number,
    ) {

        await refreshTokenRepository.deleteByUserId(
            prisma,
            userId,
        );

    }

}

export const tokenService =
    new TokenService();