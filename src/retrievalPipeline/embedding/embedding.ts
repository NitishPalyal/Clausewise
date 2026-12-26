import {
  EMBEDDING_DIMENSIONS,
  MAX_RETRIES,
  MODEL,
} from "../../shared/variable.ts";
import ai from "../../../worker/src/lib/ai.ts";
import { throwIfAborted } from "../../lib/abort.ts";

export function normalize(vector: number[]): number[] {
  const magnitude = Math.sqrt(
    vector.reduce((sum, value) => sum + value * value, 0),
  );
  if (magnitude === 0) return vector;
  return vector.map((value) => value / magnitude);
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    throwIfAborted(signal);
    const timeout = setTimeout(() => {
      signal?.removeEventListener("abort", abort);
      resolve();
    }, ms);
    const abort = () => {
      clearTimeout(timeout);
      reject(
        signal?.reason ??
          new DOMException("The operation was aborted.", "AbortError"),
      );
    };
    signal?.addEventListener("abort", abort, { once: true });
  });
}

export async function embedBatchWithRetry(
  query: string,
  embedFn: (
    query: string,
    signal?: AbortSignal,
  ) => Promise<number[]> = callGemini,
  signal?: AbortSignal,
): Promise<number[]> {
  let lastError: unknown;

  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      throwIfAborted(signal);
      const result = await embedFn(query, signal);
      throwIfAborted(signal);
      return result;
    } catch (error) {
      throwIfAborted(signal);
      lastError = error;
      if (attempt < MAX_RETRIES - 1) await sleep(1000 * 2 ** attempt, signal);
    }
  }
  throw lastError;
}

async function callGemini(
  query: string,
  signal?: AbortSignal,
): Promise<number[]> {
  const result = await ai.models.embedContent({
    model: MODEL,
    contents: query,
    config: {
      ...(signal ? { abortSignal: signal } : {}),
      taskType: "RETRIEVAL_QUERY",
      outputDimensionality: EMBEDDING_DIMENSIONS,
    },
  });

  const values = result.embeddings?.[0]?.values;
  if (!values) {
    throw new Error("Embedding service returned no embedding for the query");
  }
  return normalize(values);
}

export async function embedQuery(
  query: string,
  embedFn: (
    query: string,
    signal?: AbortSignal,
  ) => Promise<number[]> = callGemini,
  signal?: AbortSignal,
): Promise<number[]> {
  const embedding = await embedBatchWithRetry(query, embedFn, signal);
  return embedding;
}
