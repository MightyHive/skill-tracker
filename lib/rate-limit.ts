/**
 * Rate Limiting Middleware
 * 
 * This module provides rate limiting functionality for API routes.
 * 
 * SETUP OPTIONS:
 * 
 * Option 1 (Recommended for Production): Use Upstash Redis
 * --------------------------------------------------------
 * 1. Sign up for Upstash: https://upstash.com
 * 2. Create a Redis database
 * 3. Install dependencies:
 *    npm install @upstash/ratelimit @upstash/redis
 * 4. Add to .env.local:
 *    UPSTASH_REDIS_REST_URL=your_url_here
 *    UPSTASH_REDIS_REST_TOKEN=your_token_here
 * 5. Uncomment the Upstash implementation below
 * 
 * Option 2 (Development/Simple Deployments): Use in-memory store (current)
 * -------------------------------------------------------------------------
 * Works for single-server deployments. Data is lost on restart.
 * Not suitable for multi-instance production deployments.
 * No additional setup required.
 */

import { NextResponse } from "next/server";

// Uncomment for Upstash implementation:
// import { Ratelimit } from "@upstash/ratelimit";
// import { Redis } from "@upstash/redis";

/**
 * In-memory rate limiter (Option 2)
 * NOTE: This is NOT suitable for production multi-instance deployments
 */
class InMemoryRateLimiter {
    private requests: Map<string, number[]> = new Map();
    private windowMs: number;
    private maxRequests: number;

    constructor(maxRequests: number, windowMs: number) {
        this.maxRequests = maxRequests;
        this.windowMs = windowMs;
    }

    async limit(identifier: string): Promise<{ success: boolean; limit: number; remaining: number; reset: number }> {
        const now = Date.now();
        const windowStart = now - this.windowMs;

        // Get existing requests for this identifier
        let requests = this.requests.get(identifier) || [];

        // Filter out requests outside the current window
        requests = requests.filter(timestamp => timestamp > windowStart);

        // Check if limit exceeded
        if (requests.length >= this.maxRequests) {
            const oldestRequest = requests[0];
            const reset = oldestRequest + this.windowMs;

            return {
                success: false,
                limit: this.maxRequests,
                remaining: 0,
                reset: Math.ceil((reset - now) / 1000), // seconds until reset
            };
        }

        // Add current request
        requests.push(now);
        this.requests.set(identifier, requests);

        return {
            success: true,
            limit: this.maxRequests,
            remaining: this.maxRequests - requests.length,
            reset: Math.ceil(this.windowMs / 1000),
        };
    }

    // Cleanup old entries periodically to prevent memory leaks
    cleanup() {
        const now = Date.now();
        for (const [identifier, requests] of this.requests.entries()) {
            const filtered = requests.filter(timestamp => timestamp > now - this.windowMs);
            if (filtered.length === 0) {
                this.requests.delete(identifier);
            } else {
                this.requests.set(identifier, filtered);
            }
        }
    }
}

// Create rate limiters with different limits for different route types
const publicLimiter = new InMemoryRateLimiter(10, 60 * 1000); // 10 requests per minute
const authenticatedLimiter = new InMemoryRateLimiter(60, 60 * 1000); // 60 requests per minute
const adminLimiter = new InMemoryRateLimiter(120, 60 * 1000); // 120 requests per minute

// Cleanup old entries every 5 minutes
setInterval(() => {
    publicLimiter.cleanup();
    authenticatedLimiter.cleanup();
    adminLimiter.cleanup();
}, 5 * 60 * 1000);

/*
// Upstash implementation (Option 1 - Recommended for Production):
// Uncomment this section after setting up Upstash and installing dependencies

const redis = Redis.fromEnv();

const publicLimiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(10, "1 m"),
    analytics: true,
    prefix: "ratelimit:public",
});

const authenticatedLimiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(60, "1 m"),
    analytics: true,
    prefix: "ratelimit:auth",
});

const adminLimiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(120, "1 m"),
    analytics: true,
    prefix: "ratelimit:admin",
});
*/

export type RateLimitTier = "public" | "authenticated" | "admin";

/**
 * Rate limit an API request
 * 
 * @param identifier - Unique identifier for the client (IP, user ID, etc.)
 * @param tier - Rate limit tier to apply
 * @returns NextResponse with 429 if rate limited, null if allowed
 * 
 * @example
 * ```typescript
 * // In an API route:
 * const clientIp = request.headers.get("x-forwarded-for") || "unknown";
 * const rateLimitResponse = await rateLimit(clientIp, "public");
 * if (rateLimitResponse) {
 *   return rateLimitResponse; // 429 Too Many Requests
 * }
 * ```
 */
export async function rateLimit(
    identifier: string,
    tier: RateLimitTier = "authenticated"
): Promise<NextResponse | null> {
    // Select appropriate limiter
    const limiter = tier === "admin"
        ? adminLimiter
        : tier === "authenticated"
            ? authenticatedLimiter
            : publicLimiter;

    // Check rate limit
    const result = await limiter.limit(identifier);

    // Return 429 if rate limited
    if (!result.success) {
        return NextResponse.json(
            {
                error: "Too many requests",
                message: `Rate limit exceeded. Try again in ${result.reset} seconds.`,
            },
            {
                status: 429,
                headers: {
                    "X-RateLimit-Limit": result.limit.toString(),
                    "X-RateLimit-Remaining": result.remaining.toString(),
                    "X-RateLimit-Reset": result.reset.toString(),
                    "Retry-After": result.reset.toString(),
                },
            }
        );
    }

    // No rate limit hit - return null to continue
    return null;
}

/**
 * Helper to get client identifier from request
 * Uses IP address from various headers, falling back to "unknown"
 */
export function getClientIdentifier(request: Request): string {
    // Try to get real IP from various header formats
    const forwardedFor = request.headers.get("x-forwarded-for");
    if (forwardedFor) {
        return forwardedFor.split(",")[0].trim();
    }

    const realIp = request.headers.get("x-real-ip");
    if (realIp) {
        return realIp;
    }

    const cfConnectingIp = request.headers.get("cf-connecting-ip");
    if (cfConnectingIp) {
        return cfConnectingIp;
    }

    return "unknown";
}

/**
 * Add rate limit headers to a response (for successful requests)
 * This helps clients understand their rate limit status
 */
export function addRateLimitHeaders(
    response: NextResponse,
    limit: number,
    remaining: number,
    reset: number
): NextResponse {
    response.headers.set("X-RateLimit-Limit", limit.toString());
    response.headers.set("X-RateLimit-Remaining", remaining.toString());
    response.headers.set("X-RateLimit-Reset", reset.toString());
    return response;
}
