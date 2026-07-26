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
        }
    }
}

export {};