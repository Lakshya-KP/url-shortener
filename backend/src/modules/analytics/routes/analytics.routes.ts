import { Router } from "express";

import { analyticsController } from "../controllers/analytics.controller.js";

import { authenticate } from "../../../common/middlewares/authenticate.middleware.js";
import { validateQuery } from "../../../common/middlewares/validate.middleware.js";

import { overviewQuerySchema } from "../validators/analytics-query.validator.js";

const router = Router();

router.use(authenticate);

router.get(
    "/overview",
    validateQuery(overviewQuerySchema),
    analyticsController.overview,
);

export default router;
