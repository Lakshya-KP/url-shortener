import Express from "express";

import healthRoutes from "../modules/health/routes/health-routes.js";

export function registerRoutes(app: Express.Application) {
    app.use("/health", healthRoutes);
}