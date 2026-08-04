import { NextFunction, Request, Response } from "express";

import { NotFoundError } from "../errors/NotFoundError.js";

/**
 * Runs after every router, so an unmatched path becomes a JSON 404 instead of
 * Express's default HTML response.
 */
export function notFoundHandler(
    req: Request,
    _res: Response,
    next: NextFunction,
) {
    next(
        new NotFoundError(
            `Route ${req.method} ${req.originalUrl} not found`,
        ),
    );
}
