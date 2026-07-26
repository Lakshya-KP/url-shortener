import jwt, { SignOptions } from "jsonwebtoken";
import type { AccessTokenPayload, RefreshTokenPayload } from "../interfaces/jwt-payload.interface.js";
import { env } from "../../config/env.js";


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
        return jwt.verify(
            token,
            env.JWT_ACCESS_SECRET
        ) as AccessTokenPayload
    }

    verifyRefreshToken(token: string): RefreshTokenPayload {
        return jwt.verify(
            token,
            env.JWT_REFRESH_SECRET
        ) as RefreshTokenPayload
    }
}

export const jwtService = new JwtService;