import { Router } from "express";

import { redirectController } from "../controllers/redirect.controller.js";

import { validate } from "../../../common/middlewares/validate.middleware.js";
import { unlockLimiter } from "../../../common/middlewares/rate-limit.middleware.js";

import { unlockUrlSchema } from "../../urls/validators/list-urls.validator.js";

/**
 * Unauthenticated link endpoints the frontend calls directly, mounted under
 * /api/v1/links.
 */
const router = Router();

router.get(
    "/:shortCode/preview",
    redirectController.preview,
);

router.post(
    "/:shortCode/unlock",
    unlockLimiter,
    validate(unlockUrlSchema),
    redirectController.unlock,
);

export default router;
