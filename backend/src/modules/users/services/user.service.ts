import { Prisma } from "@prisma/client";

import { userRepository } from "../repositories/user.repository.js";
import { prisma } from "../../../config/prisma.js";
import { passwordService } from "../../../common/services/password.service.js";
import { tokenService } from "../../auth/services/token.service.js";

import {
    buildPaginationMeta,
    toSkip,
} from "../../../common/utils/pagination.js";

import { ConflictError } from "../../../common/errors/ConflictError.js";
import { NotFoundError } from "../../../common/errors/NotFoundError.js";
import { UnauthorizedError } from "../../../common/errors/UnauthorizedError.js";

import type { ListUsersQuery } from "../validators/list-users.validator.js";

export class UserService {
    async create(name: string, email: string, password: string) {
        const existingUser = await userRepository.findByEmail(prisma, email);
        if (existingUser) {
            throw new ConflictError("User already exists");
        }

        const hashedPassword = await passwordService.hash(password);
        return userRepository.create(prisma, { name, email, password: hashedPassword })
    }

    async findById(id: number) {
        return userRepository.findById(prisma, id);
    }

    async findByEmail(email: string){
        return userRepository.findByEmail(prisma, email);
    }

    async update(id: number, data: {name?: string, email?: string}){
        return userRepository.update(prisma, id, data);
    }

    async delete(id: number){
        return userRepository.delete(prisma, id);
    }

    async getByIdOrFail(id: number) {

        const user = await userRepository.findById(
            prisma,
            id,
        );

        if (!user) {
            throw new NotFoundError("User not found");
        }

        return user;

    }

    async updateProfile(
        id: number,
        data: { name?: string; email?: string },
    ) {

        if (data.email) {

            const existing =
                await userRepository.findByEmail(
                    prisma,
                    data.email,
                );

            if (existing && existing.id !== id) {
                throw new ConflictError(
                    "Email is already in use",
                );
            }

        }

        return userRepository.update(prisma, id, data);

    }

    /**
     * Changing a password invalidates every existing session — a password reset
     * that leaves old refresh tokens alive is not a reset.
     */
    async changePassword(
        id: number,
        currentPassword: string,
        newPassword: string,
    ) {

        const user = await this.getByIdOrFail(id);

        const matches = await passwordService.compare(
            currentPassword,
            user.password,
        );

        if (!matches) {
            throw new UnauthorizedError(
                "Current password is incorrect",
            );
        }

        const hashedPassword =
            await passwordService.hash(newPassword);

        await userRepository.update(prisma, id, {
            password: hashedPassword,
        });

        await tokenService.deleteAllRefreshTokens(id);

    }

    async deleteAccount(id: number) {

        await this.getByIdOrFail(id);

        // Refresh tokens, links and clicks cascade from the User row.
        await userRepository.delete(prisma, id);

    }

    async list(query: ListUsersQuery) {

        const where: Prisma.UserWhereInput = {};

        if (query.search) {
            // PostgreSQL compares case-sensitively by default.
            where.OR = [
                {
                    name: {
                        contains: query.search,
                        mode: "insensitive",
                    },
                },
                {
                    email: {
                        contains: query.search,
                        mode: "insensitive",
                    },
                },
            ];
        }

        if (query.role !== "all") {
            where.role = query.role;
        }

        const orderBy = {
            [query.sortBy]: query.sortOrder,
        } as Prisma.UserOrderByWithRelationInput;

        const skip = toSkip(query.page, query.limit);

        const [items, total] = await Promise.all([
            userRepository.findMany(
                prisma,
                where,
                orderBy,
                skip,
                query.limit,
            ),
            userRepository.count(prisma, where),
        ]);

        return {
            items,
            meta: buildPaginationMeta(
                total,
                query.page,
                query.limit,
            ),
        };

    }

    async updateRole(
        id: number,
        role: "USER" | "ADMIN",
    ) {

        await this.getByIdOrFail(id);

        const user = await userRepository.update(
            prisma,
            id,
            { role },
        );

        // A demoted admin should not keep tokens minted with the old role.
        await tokenService.deleteAllRefreshTokens(id);

        return user;

    }

}

export const userService = new UserService();
