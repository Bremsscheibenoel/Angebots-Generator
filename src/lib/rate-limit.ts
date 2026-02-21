import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

type RateLimitRule = {
  windowMs: number;
  maxRequests: number;
};

type Bucket = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, Bucket>();
const upstashLimiters = new Map<string, Ratelimit>();

function hasUpstashConfig(): boolean {
  return Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);
}

function getUpstashLimiter(rule: RateLimitRule): Ratelimit {
  const ruleKey = `${rule.maxRequests}:${rule.windowMs}`;
  const existing = upstashLimiters.get(ruleKey);

  if (existing) {
    return existing;
  }

  const redis = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL!,
    token: process.env.UPSTASH_REDIS_REST_TOKEN!
  });

  const limiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(rule.maxRequests, `${Math.ceil(rule.windowMs / 1000)} s`),
    prefix: "ag:ratelimit"
  });

  upstashLimiters.set(ruleKey, limiter);
  return limiter;
}

export function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    return forwardedFor.split(",")[0].trim();
  }

  const realIp = request.headers.get("x-real-ip");
  if (realIp) {
    return realIp.trim();
  }

  return "unknown";
}

export async function enforceRateLimit(key: string, rule: RateLimitRule): Promise<{
  allowed: boolean;
  retryAfterSeconds: number;
}> {
  if (hasUpstashConfig()) {
    const limiter = getUpstashLimiter(rule);
    const result = await limiter.limit(key);

    return {
      allowed: result.success,
      retryAfterSeconds: Math.max(1, Math.ceil((result.reset - Date.now()) / 1000))
    };
  }

  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || now >= bucket.resetAt) {
    buckets.set(key, {
      count: 1,
      resetAt: now + rule.windowMs
    });

    return {
      allowed: true,
      retryAfterSeconds: Math.ceil(rule.windowMs / 1000)
    };
  }

  if (bucket.count >= rule.maxRequests) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))
    };
  }

  bucket.count += 1;

  return {
    allowed: true,
    retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))
  };
}
