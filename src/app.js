import cors from "cors";
import express from "express";
import helmet from "helmet";
import { errorHandler } from "./middleware/errorHandler.js";
import { checkIpRouter } from "./routes/checkIp.js";

export function createApp() {
  const app = express();

  app.set("trust proxy", true);
  app.use(helmet());
  app.use(cors());
  app.use(express.json());
  app.use(checkIpRouter);
  app.use(errorHandler);

  return app;
}
