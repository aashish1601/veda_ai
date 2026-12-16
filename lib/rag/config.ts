import path from "path";

export type RagEnvConfig = {
  apiBase: string;
  apiKey: string;
  embeddingModel: string;
  embeddingDimension: number;
  chatModel: string;
  chatFallbackModel: string;
  indexRootDir: string;
};

export function getRagEnvConfig(): RagEnvConfig {
  const apiBase = process.env.CAPGEMINI_API_BASE?.trim();
  const apiKey = process.env.CAPGEMINI_API_KEY?.trim();

  if (!apiBase || !apiKey) {
    throw new Error(
      "CAPGEMINI_API_BASE and CAPGEMINI_API_KEY must be set in .env",
    );
  }

  const indexFolder = process.env.INDEX_FOLDER?.trim() || "faiss_index";

  return {
    apiBase,
    apiKey,
    embeddingModel: process.env.EMBEDDING_MODEL?.trim() || "text-embedding-3-small",
    embeddingDimension: Number(process.env.EMBEDDING_DIMENSION) || 1536,
    chatModel: process.env.CHAT_MODEL?.trim() || "claude-haiku-4-5-20251001",
    chatFallbackModel: process.env.CHAT_FALLBACK_MODEL?.trim() || "openai.gpt-4o",
    indexRootDir: path.isAbsolute(indexFolder)
      ? indexFolder
      : path.join(process.cwd(), indexFolder),
  };
}
