import "express";

declare global {
    namespace Express {
        interface User {
            id: number;
            email: string;
            role: "USER" | "ADMIN";
        }

        interface Request {
            user?: User;

            // Populated by the validateQuery middleware, since req.query is
            // read-only in Express 5.
            validatedQuery?: unknown;
        }
    }
}

export {};
