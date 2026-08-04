import { NextFunction, Request, Response } from "express";
import { ZodSchema } from "zod";

export function validate<T>(schema: ZodSchema<T>) {
    return (req: Request, res: Response, next: NextFunction) => {
        const result = schema.safeParse(req.body);
        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "Validation Failed",
                errors: result.error.flatten().fieldErrors
            })
        }
        req.body = result.data;
        next();
    }
}

/**
 * Express 5 exposes `req.query` through a getter, so the parsed result cannot be
 * written back onto it. Validated query params land on `req.validatedQuery`
 * instead — read them with `getValidatedQuery`.
 */
export function validateQuery<T>(schema: ZodSchema<T>) {
    return (req: Request, res: Response, next: NextFunction) => {
        const result = schema.safeParse(req.query);
        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "Validation Failed",
                errors: result.error.flatten().fieldErrors
            })
        }
        req.validatedQuery = result.data;
        next();
    }
}

export function getValidatedQuery<T>(req: Request): T {
    return req.validatedQuery as T;
}
