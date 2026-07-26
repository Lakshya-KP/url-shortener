import jwt, { JwtPayload, SignOptions } from "jsonwebtoken";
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

    verifyAccessToken(token: string): JwtPayload {
        return jwt.verify(
            token,
            env.JWT_ACCESS_SECRET
        ) as JwtPayload
    }

    verifyRefreshToken(token: string): JwtPayload {
        return jwt.verify(
            token,
            env.JWT_REFRESH_SECRET
        ) as JwtPayload
    }
}

export const jwtService = new JwtService;