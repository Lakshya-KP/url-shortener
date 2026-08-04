import { Prisma } from "@prisma/client";

import { PrismaExecutor } from "../../../common/types/prisma-executor.js";

export interface CreateUrlData {
    shortCode: string;
    originalUrl: string;
    userId: number;
    title?: string | null;
    passwordHash?: string | null;
    expiresAt?: Date | null;
}

export interface UpdateUrlData {
    originalUrl?: string;
    title?: string | null;
    passwordHash?: string | null;
    expiresAt?: Date | null;
    isActive?: boolean;
}

export class UrlRepository {

    async create(
        db: PrismaExecutor,
        data: CreateUrlData,
    ) {
        return db.url.create({
            data,
        });
    }

    async findById(
        db: PrismaExecutor,
        id: number,
    ) {
        return db.url.findUnique({
            where: { id },
        });
    }

    async findByShortCode(
        db: PrismaExecutor,
        shortCode: string,
    ) {
        return db.url.findUnique({
            where: { shortCode },
        });
    }

    async findMany(
        db: PrismaExecutor,
        where: Prisma.UrlWhereInput,
        orderBy: Prisma.UrlOrderByWithRelationInput,
        skip: number,
        take: number,
    ) {
        return db.url.findMany({
            where,
            orderBy,
            skip,
            take,
        });
    }

    async count(
        db: PrismaExecutor,
        where: Prisma.UrlWhereInput,
    ) {
        return db.url.count({ where });
    }

    async update(
        db: PrismaExecutor,
        id: number,
        data: UpdateUrlData,
    ) {
        return db.url.update({
            where: { id },
            data,
        });
    }

    async delete(
        db: PrismaExecutor,
        id: number,
    ) {
        return db.url.delete({
            where: { id },
        });
    }

    /**
     * Keeps the denormalised counters on Url in step with the Click table.
     */
    async registerClick(
        db: PrismaExecutor,
        id: number,
        clickedAt: Date,
    ) {
        return db.url.update({
            where: { id },
            data: {
                clickCount: { increment: 1 },
                lastClickedAt: clickedAt,
            },
        });
    }

    async aggregateForUser(
        db: PrismaExecutor,
        userId: number,
    ) {
        return db.url.aggregate({
            where: { userId },
            _count: { _all: true },
            _sum: { clickCount: true },
        });
    }

    async countActiveForUser(
        db: PrismaExecutor,
        userId: number,
        now: Date,
    ) {
        return db.url.count({
            where: {
                userId,
                isActive: true,
                OR: [
                    { expiresAt: null },
                    { expiresAt: { gt: now } },
                ],
            },
        });
    }

    async findTopForUser(
        db: PrismaExecutor,
        userId: number,
        take: number,
    ) {
        return db.url.findMany({
            where: { userId },
            orderBy: { clickCount: "desc" },
            take,
        });
    }

}

export const urlRepository = new UrlRepository();
