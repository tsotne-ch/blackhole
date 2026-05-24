import { Router } from "express";
import { transcribeAudio, isOpenAiConfigured } from "../services/openaiService.js";
import { audioUpload } from "../middleware/upload.js";
import { z } from "zod";

export const audioRouter = Router();

const transcribeBodySchema = z.object({
  sessionId: z.string().uuid().optional(),
});

audioRouter.post(
  "/transcribe",
  audioUpload.single("audio"),
  async (req, res, next) => {
    try {
      transcribeBodySchema.parse(req.body);

      if (!isOpenAiConfigured()) {
        res.status(503).json({
          error: "Transcription requires OPENAI_API_KEY in environment",
        });
        return;
      }

      if (!req.file) {
        res.status(400).json({ error: "Audio file is required (field name: audio)" });
        return;
      }

      const transcript = await transcribeAudio(
        req.file.buffer,
        req.file.originalname || "recording.webm",
      );

      res.json({
        transcript,
        sessionId: req.body.sessionId ?? null,
      });
    } catch (err) {
      next(err);
    }
  },
);
