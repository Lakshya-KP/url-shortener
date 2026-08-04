import { Prisma } from "@prisma/client";

import { PrismaExecutor } from "../../../common/types/prisma-executor.js";

export class UserRepository {
    async create(db: PrismaExecutor, data: { name: string, email: string, password: string }) {
        return db.user.create({
            data
        });
    }

    async findById(db: PrismaExecutor, id: number) {
        return db.user.findUnique({
            where: { id }
        })
    }

    async findByEmail(db: PrismaExecutor, email: string) {
        return db.user.findUnique({
            where: { email }
        })
    }

    async findMany(
        db: PrismaExecutor,
        where: Prisma.UserWhereInput,
        orderBy: Prisma.UserOrderByWithRelationInput,
        skip: number,
        take: number,
    ) {
        return db.user.findMany({
            where,
            orderBy,
            skip,
            take,
            include: {
                _count: {
                    select: { urls: true },
                },
            },
        })
    }

    async count(db: PrismaExecutor, where: Prisma.UserWhereInput) {
        return db.user.count({ where })
    }

    async update(db: PrismaExecutor, id: number, data: Partial<{ name: string; email: string; password: string; role: "USER" | "ADMIN" }>) {
        return db.user.update({
            where: { id },
            data
        })
    }

    async delete(db: PrismaExecutor, id: number) {
        return db.user.delete({
            where: { id }
        })
    }
}

export const userRepository = new UserRepository();
