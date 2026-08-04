import { Router } from "express";

import { redirectController } from "../controllers/redirect.controller.js";

/**
 * Mounted last, at the application root — every path that did not match the API
 * is treated as a short code.
 */
const router = Router();

router.get(
    "/:shortCode",
    redirectController.redirect,
);

export default router;
