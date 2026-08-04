export interface PaginationMeta {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
}

export function buildPaginationMeta(
    total: number,
    page: number,
    limit: number,
): PaginationMeta {

    const totalPages =
        limit > 0 ? Math.ceil(total / limit) : 0;

    return {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1 && total > 0,
    };

}

export function toSkip(
    page: number,
    limit: number,
): number {
    return (page - 1) * limit;
}
