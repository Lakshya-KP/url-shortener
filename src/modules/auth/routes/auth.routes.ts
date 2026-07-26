import { Router } from "express";

import { authController } from "../controllers/auth.controller.js";

import { loginSchema } from "../validators/login.validator.js";
import { registerSchema } from "../validators/register.validator.js";
import { validate } from "../../../common/middlewares/validate.middleware.js";
import { authenticate } from "../../../common/middlewares/authenticate.middleware.js";

const router = Router();

router.post(
    "/register",
    validate(registerSchema),
    authController.register,
);

router.post(
    "/login",
    validate(loginSchema),
    authController.login,
);

router.post(
    "/refresh",
    authController.refresh,
);

router.post(
    "/logout",
    authController.logout,
);

router.post(
    "/logout-all",
    authenticate,
    authController.logoutAll,
);

export default router;