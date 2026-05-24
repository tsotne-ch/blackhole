import cors from "cors";
import express from "express";
import { interviewRouter } from "./routes/interview.js";
import { companyRouter } from "./routes/company.js";
import { audioRouter } from "./routes/audio.js";
import { authRouter } from "./routes/auth.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { isOpenAiConfigured } from "./services/openaiService.js";

function parseCorsOrigins(): string[] | true {
  const raw = process.env.CORS_ORIGIN?.trim();
  if (!raw) return true;
  const origins = raw.split(",").map((o) => o.trim()).filter(Boolean);
  return origins.length ? origins : true;
}

export function createApp(): express.Express {
  const app = express();

  app.use(
    cors({
      origin: parseCorsOrigins(),
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "1mb" }));

  app.get("/health", (_req, res) => {
    res.json({
      ok: true,
      service: "blackhole-backend",
      openai: isOpenAiConfigured(),
      vercel: Boolean(process.env.VERCEL),
    });
  });

  app.use("/api/auth", authRouter);
  app.use("/api/interview", interviewRouter);
  app.use("/api/company", companyRouter);
  app.use("/api/audio", audioRouter);

  app.use(errorHandler);

  return app;
}
