import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { authRouter } from "./routes/auth";
import { petsRouter } from "./routes/pets";
import { clinicsRouter } from "./routes/clinics";
import { appointmentsRouter } from "./routes/appointments";
import { adminRouter } from "./routes/admin";
import { publicRouter } from "./routes/public";

export function createApp() {
  const app = express();
  app.set("trust proxy", 1);

  const allowedOrigins = (process.env.CLIENT_URL ?? "http://localhost:5173")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(helmet());
  app.use(
    cors({
      origin: allowedOrigins.length === 1 ? allowedOrigins[0] : allowedOrigins,
      credentials: true,
    })
  );
  app.use(express.json());

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.get("/", (_req, res) => {
    res.json({ status: "ok", service: "pawcare-api" });
  });

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", service: "pawcare-api" });
  });

  app.use("/api/auth", authLimiter, authRouter);
  app.use("/api/pets", petsRouter);
  app.use("/api", clinicsRouter);
  app.use("/api/appointments", appointmentsRouter);
  app.use("/api/admin", adminRouter);
  app.use("/api", publicRouter);

  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error("Unhandled API error:", err);
    res.status(500).json({ error: "Internal server error" });
  });

  return app;
}
