import type { FastifyRequest, FastifyReply } from 'fastify';
import { featureFlagManager } from '../../core/feature-flags/index.js';
import { logger } from '../../core/logger/index.js';

/**
 * In-memory rate limiting store.
 * In production, use Redis or similar for distributed rate limiting.
 */
interface RateLimitEntry {
    count: number;
    resetTime: number;
}

const rateLimitStore = new Map<string, RateLimitEntry>();

// Periodic cleanup interval reference
let cleanupIntervalId: NodeJS.Timeout | null = null;
const CLEANUP_INTERVAL_MS = 60 * 1000; // 1 minute

/**
 * Rate Limiting Hook
 * Limits requests per minute based on RATE_LIMIT_PER_MINUTE feature flag.
 * Uses user ID if authenticated, otherwise falls back to IP address.
 */
export async function rateLimitHook(
    request: FastifyRequest,
    reply: FastifyReply
): Promise<void> {
    const limit = featureFlagManager.getRateLimitPerMinute();
    const windowMs = 60 * 1000; // 1 minute window

    // Use userId if authenticated, otherwise use IP
    const identifier = request.user?.userId || request.ip || 'unknown';
    const key = `rate_limit:${identifier}`;

    const now = Date.now();
    let entry = rateLimitStore.get(key);

    if (!entry || now > entry.resetTime) {
        // Start new window
        entry = {
            count: 1,
            resetTime: now + windowMs,
        };
        rateLimitStore.set(key, entry);
    } else {
        entry.count++;
    }

    // Set rate limit headers
    const remaining = Math.max(0, limit - entry.count);
    const resetSeconds = Math.ceil((entry.resetTime - now) / 1000);

    reply.header('X-RateLimit-Limit', limit);
    reply.header('X-RateLimit-Remaining', remaining);
    reply.header('X-RateLimit-Reset', resetSeconds);

    if (entry.count > limit) {
        logger.warn('Rate limit exceeded', {
            identifier,
            count: entry.count,
            limit,
        });

        reply.code(429).send({
            success: false,
            error: {
                code: 'RATE_LIMIT_EXCEEDED',
                message: 'Too many requests. Please try again later.',
                retryAfter: resetSeconds,
            },
        });
        return;
    }

    logger.debug('Rate limit check passed', {
        identifier,
        count: entry.count,
        limit,
        remaining,
    });
}

/**
 * Cleanup expired entries to prevent memory leaks.
 */
function cleanupExpiredEntries(now: number): void {
    let cleanedCount = 0;
    for (const [key, entry] of rateLimitStore.entries()) {
        if (now > entry.resetTime) {
            rateLimitStore.delete(key);
            cleanedCount++;
        }
    }
    if (cleanedCount > 0) {
        logger.debug('Rate limit cleanup completed', { cleanedCount, remaining: rateLimitStore.size });
    }
}

/**
 * Start periodic cleanup of expired rate limit entries.
 * Should be called when server starts.
 */
export function startRateLimitCleanup(): void {
    if (cleanupIntervalId) {
        return; // Already running
    }
    cleanupIntervalId = setInterval(() => {
        cleanupExpiredEntries(Date.now());
    }, CLEANUP_INTERVAL_MS);
    logger.debug('Rate limit cleanup interval started');
}

/**
 * Stop periodic cleanup of expired rate limit entries.
 * Should be called when server shuts down.
 */
export function stopRateLimitCleanup(): void {
    if (cleanupIntervalId) {
        clearInterval(cleanupIntervalId);
        cleanupIntervalId = null;
        logger.debug('Rate limit cleanup interval stopped');
    }
}

/**
 * Reset rate limit for a specific identifier (useful for testing).
 */
export function resetRateLimit(identifier: string): void {
    rateLimitStore.delete(`rate_limit:${identifier}`);
}

/**
 * Get current rate limit stats for a specific identifier.
 */
export function getRateLimitStats(identifier: string): RateLimitEntry | undefined {
    return rateLimitStore.get(`rate_limit:${identifier}`);
}

/**
 * Clear all rate limit entries (useful for testing).
 */
export function clearAllRateLimits(): void {
    rateLimitStore.clear();
}

