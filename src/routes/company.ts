import { Router } from "express";
import { answerCompanyFaq, getCompanyProfile } from "../services/companyService.js";
import { faqSchema } from "../validation/schemas.js";

export const companyRouter = Router();

companyRouter.post("/faq", async (req, res, next) => {
  try {
    const { question } = faqSchema.parse(req.body);
    const result = await answerCompanyFaq(question);
    res.json({
      question,
      answer: result.answer,
      source: result.source,
    });
  } catch (err) {
    next(err);
  }
});

companyRouter.get("/profile", (_req, res) => {
  res.json(getCompanyProfile());
});
