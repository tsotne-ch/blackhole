import "dotenv/config";
import { createApp } from "./app.js";
import { isOpenAiConfigured } from "./services/openaiService.js";

const app = createApp();
const port = Number(process.env.PORT ?? 3001);

app.listen(port, () => {
  console.log(`Blackhole backend listening on http://localhost:${port}`);
  if (!isOpenAiConfigured()) {
    console.warn("OPENAI_API_KEY not set — using fallback questions and evaluations.");
  }
});
