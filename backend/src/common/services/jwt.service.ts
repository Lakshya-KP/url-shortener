import jwt, { SignOptions } from "jsonwebtoken";
import type { AccessTokenPayload, RefreshTokenPayload } from "../interfaces/jwt-payload.interface.js";
import { env } from "../../config/env.js";
import { UnauthorizedError } from "../errors/UnauthorizedError.js";


export class JwtService {
    generateAccessToken(payload: object): string {
        return jwt.sign(
            payload,
            env.JWT_ACCESS_SECRET,
            { expiresIn: env.ACCESS_TOKEN_EXPIRY } as SignOptions
        );
    }

    generateRefreshToken(payload: object): string {
        return jwt.sign(
            payload,
            env.JWT_REFRESH_SECRET,
            {expiresIn: env.REFRESH_TOKEN_EXPIRY} as SignOptions
        );
    }

    verifyAccessToken(token: string): AccessTokenPayload {
        try {
            return jwt.verify(
                token,
                env.JWT_ACCESS_SECRET
            ) as AccessTokenPayload
        } catch {
            // Surface as 401 so the client knows to refresh, not as a 500.
            throw new UnauthorizedError("Invalid or expired access token");
        }
    }

    verifyRefreshToken(token: string): RefreshTokenPayload {
        try {
            return jwt.verify(
                token,
                env.JWT_REFRESH_SECRET
            ) as RefreshTokenPayload
        } catch {
            throw new UnauthorizedError("Invalid or expired refresh token");
        }
    }

    /**
     * Reads `exp` off an already-signed token so persisted expiry always
     * matches the token itself rather than a hardcoded duration.
     */
    getExpiry(token: string): Date {
        const decoded = jwt.decode(token) as { exp?: number } | null;

        if (!decoded?.exp) {
            throw new UnauthorizedError("Token has no expiry");
        }

        return new Date(decoded.exp * 1000);
    }
}

export const jwtService = new JwtService;
