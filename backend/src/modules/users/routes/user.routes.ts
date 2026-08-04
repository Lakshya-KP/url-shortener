import { Router } from "express";

import { userController } from "../controllers/user.controller.js";

import { authenticate } from "../../../common/middlewares/authenticate.middleware.js";
import { authorize } from "../../../common/middlewares/authorize.middleware.js";
import {
    validate,
    validateQuery,
} from "../../../common/middlewares/validate.middleware.js";

import {
    changePasswordSchema,
    updateProfileSchema,
    updateRoleSchema,
} from "../validators/update-profile.validator.js";
import { listUsersSchema } from "../validators/list-users.validator.js";

const router = Router();

router.use(authenticate);

// Declared before /:id so "me" is not parsed as an id.
router.get(
    "/me",
    userController.me,
);

router.patch(
    "/me",
    validate(updateProfileSchema),
    userController.updateMe,
);

router.patch(
    "/me/password",
    validate(changePasswordSchema),
    userController.changePassword,
);

router.delete(
    "/me",
    userController.deleteMe,
);

router.get(
    "/",
    authorize("ADMIN"),
    validateQuery(listUsersSchema),
    userController.list,
);

router.get(
    "/:id",
    authorize("ADMIN"),
    userController.getById,
);

router.patch(
    "/:id/role",
    authorize("ADMIN"),
    validate(updateRoleSchema),
    userController.updateRole,
);

router.delete(
    "/:id",
    authorize("ADMIN"),
    userController.remove,
);

export default router;
