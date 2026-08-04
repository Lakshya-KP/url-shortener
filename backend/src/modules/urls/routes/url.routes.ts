import { Router } from "express";

import { urlController } from "../controllers/url.controller.js";
import { analyticsController } from "../../analytics/controllers/analytics.controller.js";

import { authenticate } from "../../../common/middlewares/authenticate.middleware.js";
import {
    validate,
    validateQuery,
} from "../../../common/middlewares/validate.middleware.js";
import { createUrlLimiter } from "../../../common/middlewares/rate-limit.middleware.js";

import { createUrlSchema } from "../validators/create-url.validator.js";
import { updateUrlSchema } from "../validators/update-url.validator.js";
import {
    aliasAvailabilitySchema,
    listUrlsSchema,
} from "../validators/list-urls.validator.js";
import {
    breakdownQuerySchema,
    recentClicksQuerySchema,
    timeseriesQuerySchema,
} from "../../analytics/validators/analytics-query.validator.js";

const router = Router();

router.use(authenticate);

// Declared before /:id so the literal path is not captured as an id.
router.get(
    "/alias-available",
    validateQuery(aliasAvailabilitySchema),
    urlController.checkAlias,
);

router.post(
    "/",
    createUrlLimiter,
    validate(createUrlSchema),
    urlController.create,
);

router.get(
    "/",
    validateQuery(listUrlsSchema),
    urlController.list,
);

router.get(
    "/:id",
    urlController.getById,
);

router.patch(
    "/:id",
    validate(updateUrlSchema),
    urlController.update,
);

router.delete(
    "/:id",
    urlController.remove,
);

router.get(
    "/:id/analytics",
    analyticsController.summary,
);

router.get(
    "/:id/analytics/timeseries",
    validateQuery(timeseriesQuerySchema),
    analyticsController.timeseries,
);

router.get(
    "/:id/analytics/breakdown",
    validateQuery(breakdownQuerySchema),
    analyticsController.breakdown,
);

router.get(
    "/:id/analytics/clicks",
    validateQuery(recentClicksQuerySchema),
    analyticsController.recentClicks,
);

export default router;
