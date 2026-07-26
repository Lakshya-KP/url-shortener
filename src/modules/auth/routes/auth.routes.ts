import { Router } from "express";
import { authController } from "../controllers/auth.controller.js";
import { validate } from "../../../common/middlewares/validate.middleware.js";
import { registerSchema } from "../validators/register.validator.js";
import { loginSchema } from "../validators/login.validator.js";

const router = Router();

router.post(
    "/register",
    validate(registerSchema),
    authController.register
)

router.post(
    "/login",
    validate(loginSchema),
    authController.login
)

export default router;