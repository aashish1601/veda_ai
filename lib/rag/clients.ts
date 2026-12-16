import { ChatOpenAI, OpenAIEmbeddings } from "@langchain/openai";
import type { BaseMessage } from "@langchain/core/messages";
import type OpenAI from "openai";
import { getRagEnvConfig } from "./config";

/**
 * Custom OpenAIEmbeddings subclass that forces `encoding_format: "float"`.
 * Prevents the OpenAI v4+ SDK default `encoding_format: "base64"` from
 * mis-decoding float arrays returned by OpenAI-compatible LiteLLM gateways.
 */
class FloatOpenAIEmbeddings extends OpenAIEmbeddings {
  protected override embeddingWithRetry(
    request: OpenAI.EmbeddingCreateParams,
  ) {
    return super.embeddingWithRetry({
      ...request,
      encoding_format: "float",
    });
  }
}

/**
 * Custom ChatOpenAI subclass compatible with AWS Bedrock Claude models behind
 * an OpenAI/LiteLLM proxy, where sending both `temperature` and `top_p` fails.
 */
class CapgeminiChatOpenAI extends ChatOpenAI {
  override invocationParams(
    options?: this["ParsedCallOptions"],
    extra?: { streaming?: boolean },
  ) {
    const params = super.invocationParams(options, extra);
    if (String(this.model).toLowerCase().includes("claude")) {
      delete params.top_p;
      delete params.frequency_penalty;
      delete params.presence_penalty;
    }
    return params;
  }
}

export function createEmbeddings(): OpenAIEmbeddings {
  const cfg = getRagEnvConfig();
  return new FloatOpenAIEmbeddings({
    apiKey: cfg.apiKey,
    model: cfg.embeddingModel,
    dimensions: cfg.embeddingDimension,
    batchSize: 64,
    configuration: { baseURL: cfg.apiBase },
  });
}

export function createChatModel(modelName: string): ChatOpenAI {
  const cfg = getRagEnvConfig();
  return new CapgeminiChatOpenAI({
    apiKey: cfg.apiKey,
    model: modelName,
    temperature: 0,
    maxTokens: 4096,
    timeout: 55_000,
    configuration: { baseURL: cfg.apiBase },
  });
}

function extractMessageText(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === "string") return part;
        if (part && typeof part === "object" && "text" in part) {
          return String((part as { text: unknown }).text ?? "");
        }
        return "";
      })
      .join("\n");
  }
  return String(content ?? "");
}

export async function invokeChatWithFallback(
  messages: BaseMessage[],
): Promise<{ text: string; modelUsed: string }> {
  const cfg = getRagEnvConfig();
  const candidates = [cfg.chatModel, cfg.chatFallbackModel].filter(
    (m, i, arr) => Boolean(m) && arr.indexOf(m) === i,
  );

  let lastError: unknown;
  for (const modelName of candidates) {
    try {
      const model = createChatModel(modelName);
      const response = await model.invoke(messages);
      const text = extractMessageText(response.content).trim();
      if (!text) {
        throw new Error(`Empty response returned by ${modelName}`);
      }
      return { text, modelUsed: modelName };
    } catch (error) {
      console.error(`[CapgeminiLLM] Model "${modelName}" failed:`, error);
      lastError = error;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("All configured chat models failed");
}

export function parseJsonFromModel<T>(rawText: string): T {
  const stripped = rawText
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(stripped) as T;
  } catch {
    const startObj = stripped.indexOf("{");
    const endObj = stripped.lastIndexOf("}");
    if (startObj !== -1 && endObj > startObj) {
      return JSON.parse(stripped.slice(startObj, endObj + 1)) as T;
    }
    throw new Error("Model output did not contain valid JSON");
  }
}
