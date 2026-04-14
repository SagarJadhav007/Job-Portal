import OpenAI from "openai";

const OPENROUTER_DEFAULT_BASE = "https://openrouter.ai/api/v1";

/** OpenRouter is preferred when OPENROUTER_API_KEY is set; otherwise OPENAI_API_KEY + optional OPENAI_BASE_URL. */
export function isAiConfigured() {
  return Boolean(
    process.env.OPENROUTER_API_KEY?.trim() || process.env.OPENAI_API_KEY?.trim()
  );
}

function createOpenAICompatibleClient() {
  const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();
  if (openRouterKey) {
    const baseURL =
      process.env.OPENROUTER_BASE_URL?.trim() || OPENROUTER_DEFAULT_BASE;
    const referer =
      process.env.OPENROUTER_HTTP_REFERER?.trim() ||
      process.env.CLIENT_ORIGIN?.trim() ||
      "http://localhost:5173";
    return new OpenAI({
      apiKey: openRouterKey,
      baseURL,
      defaultHeaders: {
        "HTTP-Referer": referer,
        "X-Title":
          process.env.OPENROUTER_APP_NAME?.trim() || "Job Portal",
      },
    });
  }

  return new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    baseURL: process.env.OPENAI_BASE_URL?.trim() || undefined,
  });
}

function resolveModel() {
  if (process.env.OPENROUTER_API_KEY?.trim()) {
    return process.env.OPENROUTER_MODEL?.trim() || "openai/gpt-4o-mini";
  }
  return process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
}

/**
 * @param {{ systemPrompt: string; userPrompt: string; maxTokens?: number }} opts
 */
export async function chatJsonObject(opts) {
  const { systemPrompt, userPrompt, maxTokens = 2500 } = opts;
  if (!isAiConfigured()) {
    const err = new Error(
      "AI is not configured. Set OPENROUTER_API_KEY (recommended) or OPENAI_API_KEY in the server environment."
    );
    err.code = "AI_NOT_CONFIGURED";
    throw err;
  }

  const client = createOpenAICompatibleClient();
  const model = resolveModel();

  const res = await client.chat.completions.create({
    model,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    response_format: { type: "json_object" },
    temperature: 0.15,
    max_tokens: maxTokens,
  });

  const text = res.choices[0]?.message?.content || "{}";
  try {
    return JSON.parse(text);
  } catch {
    const err = new Error("AI returned invalid JSON");
    err.code = "AI_PARSE_ERROR";
    throw err;
  }
}
