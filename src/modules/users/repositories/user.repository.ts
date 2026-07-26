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