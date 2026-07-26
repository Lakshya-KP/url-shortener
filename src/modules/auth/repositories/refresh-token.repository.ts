import { PrismaExecutor } from "../../../common/types/prisma-executor.js";

export class RefreshTokenRepository {

    async create(
        db: PrismaExecutor,
        data: {
            token: string;
            userId: number;
            expiresAt: Date;
        },
    ) {
        return db.refreshToken.create({
            data,
        });
    }

    async findByToken(
        db: PrismaExecutor,
        token: string,
    ) {
        return db.refreshToken.findUnique({
            where: {
                token,
            },
        });
    }

    async deleteByToken(
        db: PrismaExecutor,
        token: string,
    ) {
        return db.refreshToken.delete({
            where: {
                token,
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