import { Request, Response } from "express";
import { successResponse } from "../../../common/utils/api-response.js";

export class HealthController {

    check = (
        req: Request,
        res: Response,
    ) => {

        res.json(
            successResponse(
                {
                    status: "UP",
                },
                "Server is healthy",
            ),
        );

    };

}

export const healthController =
    new HealthController();