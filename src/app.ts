import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";

import { registerRoutes } from "./routes/index.js";
import { errorHandler } from "./common/middlewares/error-handler.middleware.js";

const app = express();

app.use(helmet());

app.use(cors());

app.use(express.json());

app.use(cookieParser());

registerRoutes(app);

app.use(errorHandler);

export default app;