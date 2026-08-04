import { PrismaExecutor } from "../../../common/types/prisma-executor.js";

export class RefreshTokenRepository {

    async create(
        db: PrismaExecutor,
        data: {
            tokenHash: string;
            userId: number;
            expiresAt: Date;
        },
    ) {
        return db.refreshToken.create({
            data,
        });
    }

    async findByTokenHash(
        db: PrismaExecutor,
        tokenHash: string,
    ) {
        return db.refreshToken.findUnique({
            where: {
                tokenHash,
            },
        });
    }

    async deleteByTokenHash(
        db: PrismaExecutor,
        tokenHash: string,
    ) {
        return db.refreshToken.deleteMany({
            where: {
                tokenHash,
            },
        });
    }

    async deleteByUserId(
        db: PrismaExecutor,
        userId: number,
    ) {
        return db.refreshToken.deleteMany({
            where: {
                userId,
            },
        });
    }

    async deleteExpired(
        db: PrismaExecutor,
    ) {
        return db.refreshToken.deleteMany({
            where: {
                expiresAt: {
                    lt: new Date(),
                },
            },
        });
    }

}

export const refreshTokenRepository =
    new RefreshTokenRepository();
