import { NextFunction, Request, Response } from "express";
import { ForbiddenError } from "../errors/ForbiddenError.js";

export function authorize(
    ...roles: ("USER" | "ADMIN")[]
){
    return (req: Request, res: Response, next: NextFunction) => {
        if(!req.user){
            throw new ForbiddenError();
        }
        if(!roles.includes(req.user.role)){
            throw new ForbiddenError("Insufficient permissions")
        }
        next();
    }
}