import { Prisma } from "@prisma/client";

import { prisma } from "../../../config/prisma.js";
import { env } from "../../../config/env.js";

import {
    urlRepository,
    type CreateUrlData,
    type UpdateUrlData,
} from "../repositories/url.repository.js";

import { passwordService } from "../../../common/services/password.service.js";
import { randomStringService } from "../../../common/services/random-string.service.js";

import { isReservedShortCode } from "../../../common/constants/reserved-codes.js";
import { isExpired } from "../../../common/mappers/url.mapper.js";
import {
    buildPaginationMeta,
    toSkip,
} from "../../../common/utils/pagination.js";

import { ConflictError } from "../../../common/errors/ConflictError.js";
import { ForbiddenError } from "../../../common/errors/ForbiddenError.js";
import { GoneError } from "../../../common/errors/GoneError.js";
import { NotFoundError } from "../../../common/errors/NotFoundError.js";
import { ServiceUnavailableError } from "../../../common/errors/ServiceUnavailableError.js";

import type { CreateUrlInput } from "../validators/create-url.validator.js";
import type { UpdateUrlInput } from "../validators/update-url.validator.js";
import type { ListUrlsQuery } from "../validators/list-urls.validator.js";

type UrlRecord = Prisma.UrlGetPayload<{}>;

function isUniqueViolation(error: unknown): boolean {
    return (
        error instanceof
            Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
    );
}

export class UrlService {

    private readonly MAX_CODE_ATTEMPTS = 6;

    /**
     * Widens the code by one character every couple of attempts, so a saturated
     * keyspace resolves itself instead of spinning on collisions.
     */
    private generateCandidate(attempt: number): string {

        const length =
            env.SHORT_CODE_LENGTH +
            Math.floor(attempt / 2);

        return randomStringService.generate(length);

    }

    async create(
        userId: number,
        input: CreateUrlInput,
    ) {

        const passwordHash = input.password
            ? await passwordService.hash(input.password)
            : null;

        const base: Omit<CreateUrlData, "shortCode"> = {
            originalUrl: input.originalUrl,
            userId,
            title: input.title ?? null,
            passwordHash,
            expiresAt: input.expiresAt ?? null,
        };

        if (input.customAlias) {
            return this.createWithAlias(
                base,
                input.customAlias,
            );
        }

        return this.createWithGeneratedCode(base);

    }

    private async createWithAlias(
        base: Omit<CreateUrlData, "shortCode">,
        shortCode: string,
    ) {

        try {

            return await urlRepository.create(prisma, {
                ...base,
                shortCode,
            });

        } catch (error) {

            // The uniqueness check lives in the database, so a concurrent
            // insert of the same alias surfaces here rather than as a
            // pre-flight read that raced.
            if (isUniqueViolation(error)) {
                throw new ConflictError(
                    "This alias is already taken",
                );
            }

            throw error;

        }

    }

    private async createWithGeneratedCode(
        base: Omit<CreateUrlData, "shortCode">,
    ) {

        for (
            let attempt = 0;
            attempt < this.MAX_CODE_ATTEMPTS;
            attempt++
        ) {

            const shortCode =
                this.generateCandidate(attempt);

            if (isReservedShortCode(shortCode)) {
                continue;
            }

            try {

                return await urlRepository.create(prisma, {
                    ...base,
                    shortCode,
                });

            } catch (error) {

                if (isUniqueViolation(error)) {
                    continue;
                }

                throw error;

            }

        }

        throw new ServiceUnavailableError(
            "Could not allocate a unique short code, please try again",
        );

    }

    async list(
        userId: number,
        query: ListUrlsQuery,
    ) {

        const where = this.buildListFilter(
            userId,
            query,
        );

        const orderBy = {
            [query.sortBy]: query.sortOrder,
        } as Prisma.UrlOrderByWithRelationInput;

        const skip = toSkip(query.page, query.limit);

        const [items, total] = await Promise.all([
            urlRepository.findMany(
                prisma,
                where,
                orderBy,
                skip,
                query.limit,
            ),
            urlRepository.count(prisma, where),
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

    private buildListFilter(
        userId: number,
        query: ListUrlsQuery,
    ): Prisma.UrlWhereInput {

        const now = new Date();

        const where: Prisma.UrlWhereInput = { userId };

        if (query.search) {
            // `mode: insensitive` is required on PostgreSQL, which compares
            // case-sensitively by default. MySQL's ci collation did this
            // implicitly.
            where.OR = [
                {
                    title: {
                        contains: query.search,
                        mode: "insensitive",
                    },
                },
                {
                    shortCode: {
                        contains: query.search,
                        mode: "insensitive",
                    },
                },
                {
                    originalUrl: {
                        contains: query.search,
                        mode: "insensitive",
                    },
                },
            ];
        }

        if (query.status === "active") {
            where.isActive = true;
            where.AND = [
                {
                    OR: [
                        { expiresAt: null },
                        { expiresAt: { gt: now } },
                    ],
                },
            ];
        }

        if (query.status === "inactive") {
            where.isActive = false;
        }

        if (query.status === "expired") {
            where.expiresAt = { lte: now };
        }

        return where;

    }

    /**
     * Loads a link and asserts the caller may act on it. Admins bypass the
     * ownership check; everyone else gets 404 rather than 403 so the API does
     * not confirm that someone else's id exists.
     */
    async getOwned(
        id: number,
        user: Express.User,
    ): Promise<UrlRecord> {

        const url = await urlRepository.findById(
            prisma,
            id,
        );

        if (!url) {
            throw new NotFoundError("Link not found");
        }

        if (
            url.userId !== user.id &&
            user.role !== "ADMIN"
        ) {
            throw new NotFoundError("Link not found");
        }

        return url;

    }

    async update(
        id: number,
        user: Express.User,
        input: UpdateUrlInput,
    ) {

        await this.getOwned(id, user);

        const data: UpdateUrlData = {};

        if (input.originalUrl !== undefined) {
            data.originalUrl = input.originalUrl;
        }

        if (input.title !== undefined) {
            data.title = input.title;
        }

        if (input.expiresAt !== undefined) {
            data.expiresAt = input.expiresAt;
        }

        if (input.isActive !== undefined) {
            data.isActive = input.isActive;
        }

        // null clears the password, a string replaces it, undefined leaves it.
        if (input.password !== undefined) {
            data.passwordHash =
                input.password === null
                    ? null
                    : await passwordService.hash(
                          input.password,
                      );
        }

        return urlRepository.update(prisma, id, data);

    }

    async remove(
        id: number,
        user: Express.User,
    ) {

        await this.getOwned(id, user);

        await urlRepository.delete(prisma, id);

    }

    async isAliasAvailable(
        alias: string,
    ): Promise<{
        alias: string;
        available: boolean;
        reason: string | null;
    }> {

        if (isReservedShortCode(alias)) {
            return {
                alias,
                available: false,
                reason: "This alias is reserved",
            };
        }

        const existing =
            await urlRepository.findByShortCode(
                prisma,
                alias,
            );

        return {
            alias,
            available: existing === null,
            reason: existing
                ? "This alias is already taken"
                : null,
        };

    }

    /**
     * Public lookup used by the redirect and preview endpoints. Throws the
     * status the visitor should actually see.
     */
    async resolveForVisit(
        shortCode: string,
    ): Promise<UrlRecord> {

        const url =
            await urlRepository.findByShortCode(
                prisma,
                shortCode,
            );

        if (!url) {
            throw new NotFoundError(
                "Short link not found",
            );
        }

        if (!url.isActive) {
            throw new GoneError(
                "This link has been disabled",
            );
        }

        if (isExpired(url.expiresAt)) {
            throw new GoneError(
                "This link has expired",
            );
        }

        return url;

    }

    async verifyPassword(
        url: UrlRecord,
        password: string,
    ): Promise<void> {

        if (!url.passwordHash) {
            return;
        }

        const matches = await passwordService.compare(
            password,
            url.passwordHash,
        );

        if (!matches) {
            throw new ForbiddenError(
                "Incorrect password",
            );
        }

    }

    async registerClick(
        id: number,
        clickedAt: Date,
    ) {

        await urlRepository.registerClick(
            prisma,
            id,
            clickedAt,
        );

    }

}

export const urlService = new UrlService();
