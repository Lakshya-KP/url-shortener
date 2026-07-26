import Express from "express";

import healthRoutes from "../modules/health/routes/health-routes.js";
import authRoutes from "../modules/auth/routes/auth.routes.js";

export function registerRoutes(app: Express.Application) {
    app.use("/health", healthRoutes);
    app.use("/auth", authRoutes)
}