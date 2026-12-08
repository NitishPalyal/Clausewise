import { RateLimiterRedis, RateLimiterRes } from "rate-limiter-flexible";
import { Redis } from "ioredis";
import { errorResponse } from "@/lib/helper/errorResponse.helper";
import { connection } from "@/shared/connection";

const redisClient = new Redis(connection);

redisClient.on("error", (error: Error) => {
  console.error("Rate-limit Redis error:", error);
});

// Durations are in seconds. Each operation has its own counter.
export const chatMessageRateLimiter = new RateLimiterRedis({
  storeClient: redisClient,
  keyPrefix: "clausewise:rate-limit:chat-message",
  points: 10,
  duration: 60,
});

export const documentUploadRateLimiter = new RateLimiterRedis({
  storeClient: redisClient,
  keyPrefix: "clausewise:rate-limit:document-upload",
  points: 5,
  duration: 10 * 60,
});

export const documentVersionUploadRateLimiter = new RateLimiterRedis({
  storeClient: redisClient,
  keyPrefix: "clausewise:rate-limit:document-version-upload",
  points: 5,
  duration: 10 * 60,
});

export async function checkRateLimit(
  limiter: RateLimiterRedis,
  userId: string,
) {
  try {
    await limiter.consume(userId);
    return null;
  } catch (error) {
    if (error instanceof RateLimiterRes) {
      const response = errorResponse(
        "Too many requests. Please wait before trying again.",
        "RATE_LIMIT_EXCEEDED",
        429,
      );
      const retryAfter = Math.max(1, Math.ceil(error.msBeforeNext / 1000));
      response.headers.set("Retry-After", String(retryAfter));
      return response;
    }

    console.error("Rate-limit check failed:", error);
    return errorResponse(
      "Rate limiting is temporarily unavailable. Please try again shortly.",
      "RATE_LIMIT_UNAVAILABLE",
      503,
    );
  }
}
