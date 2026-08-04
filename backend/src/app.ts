import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";

import { registerRoutes } from "./routes/index.js";
import { errorHandler } from "./common/middlewares/error-handler.middleware.js";
import { notFoundHandler } from "./common/middlewares/not-found.middleware.js";
import { env } from "./config/env.js";

const app = express();

// Behind a reverse proxy the visitor IP arrives in X-Forwarded-For, and geo
// lookups plus per-IP rate limits are only meaningful with the real address.
// A hop count, never `true` — a blanket trust lets any client spoof its own IP.
// See TRUST_PROXY_HOPS in .env.example for how to pick the number.
if (env.NODE_ENV === "production") {
    app.set("trust proxy", env.TRUST_PROXY_HOPS);
}

app.use(helmet());

app.use(
    cors({
        origin: env.CORS_ORIGIN,
        credentials: true,
    }),
);

app.use(express.json());

app.use(cookieParser());

registerRoutes(app);

app.use(notFoundHandler);

app.use(errorHandler);

export default app;
