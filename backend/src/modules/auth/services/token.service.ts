import { prisma } from "../../../config/prisma.js";

import { jwtService } from "../../../common/services/jwt.service.js";
import { hashService } from "../../../common/services/hash.service.js";

import { refreshTokenRepository } from "../repositories/refresh-token.repository.js";

import { UnauthorizedError } from "../../../common/errors/UnauthorizedError.js";

import type {
    RefreshTokenPayload,
} from "../../../common/interfaces/jwt-payload.interface.js";

interface TokenPayload {
    id: number;
    email: string;
    role: "USER" | "ADMIN";
}

export class TokenService {

    /**
     * Only the SHA-256 digest is persisted. A raw JWT overflows MySQL's default
     * 191-char unique index, and a dumped table should not yield live sessions.
     */
    private hash(token: string): string {
        return hashService.sha256(token);
    }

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

        await refreshTokenRepository.create(
            prisma,
            {
                tokenHash: this.hash(token),
                userId,
                expiresAt: jwtService.getExpiry(token),
            },
        );

    }

    async verifyRefreshToken(
        token: string,
    ): Promise<RefreshTokenPayload> {

        const payload =
            jwtService.verifyRefreshToken(token);

        const storedToken =
            await refreshTokenRepository.findByTokenHash(
                prisma,
                this.hash(token),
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

        await refreshTokenRepository.deleteByTokenHash(
            prisma,
            this.hash(token),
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
