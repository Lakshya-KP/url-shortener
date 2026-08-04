import { Request } from "express";

import { BadRequestError } from "../errors/BadRequestError.js";

/**
 * Reads a positive integer route param, e.g. the `:id` in /urls/:id.
 */
export function getIdParam(
    req: Request,
    name = "id",
): number {

    const raw = req.params[name];

    const value = Number(raw);

    if (
        !Number.isInteger(value) ||
        value <= 0
    ) {
        throw new BadRequestError(
            `Invalid ${name} parameter`,
        );
    }

    return value;

}
