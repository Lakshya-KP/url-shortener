import Express, { Router } from "express";

import healthRoutes from "../modules/health/routes/health-routes.js";
import authRoutes from "../modules/auth/routes/auth.routes.js";
import userRoutes from "../modules/users/routes/user.routes.js";
import urlRoutes from "../modules/urls/routes/url.routes.js";
import analyticsRoutes from "../modules/analytics/routes/analytics.routes.js";
import publicLinkRoutes from "../modules/redirect/routes/public-link.routes.js";
import redirectRoutes from "../modules/redirect/routes/redirect.routes.js";

import { API_PREFIX } from "../common/constants/api.js";
import { apiLimiter } from "../common/middlewares/rate-limit.middleware.js";

export function registerRoutes(app: Express.Application) {

    const api = Router();

    api.use(apiLimiter);

    api.use("/health", healthRoutes);
    api.use("/auth", authRoutes);
    api.use("/users", userRoutes);
    api.use("/urls", urlRoutes);
    api.use("/analytics", analyticsRoutes);
    api.use("/links", publicLinkRoutes);

    app.use(API_PREFIX, api);

    // Unprefixed health check, for load balancer and container probes.
    app.use("/health", healthRoutes);

    // Must stay last: this router treats any remaining single-segment path as
    // a short code.
    app.use("/", redirectRoutes);

}
