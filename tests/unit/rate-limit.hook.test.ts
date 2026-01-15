import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { resetRateLimit, getRateLimitStats } from '../../src/api/hooks/rate-limit.hook.js';

// Mock dependencies
const mockReply = {
    code: function (statusCode: number) {
        this.statusCode = statusCode;
        return this;
    },
    send: function (body: unknown) {
        this.body = body;
        return this;
    },
    header: function (_name: string, _value: unknown) {
        return this;
    },
    statusCode: 200,
    body: null as unknown,
};

const createMockRequest = (userId?: string, ip?: string) => ({
    user: userId ? { userId, email: `${userId}@test.com` } : undefined,
    ip: ip || '127.0.0.1',
});

// Mock the featureFlagManager
vi.mock('../../src/core/feature-flags/index.js', () => ({
    featureFlagManager: {
        getRateLimitPerMinute: () => 5, // Low limit for testing
    },
}));

// Mock the logger
vi.mock('../../src/core/logger/index.js', () => ({
    logger: {
        debug: () => { },
        warn: () => { },
        info: () => { },
        error: () => { },
    },
}));

import { vi } from 'vitest';
import { rateLimitHook } from '../../src/api/hooks/rate-limit.hook.js';

describe('Rate Limit Hook', () => {
    const testUserId = 'test-user-123';

    beforeEach(() => {
        // Reset rate limits before each test
        resetRateLimit(testUserId);
        resetRateLimit('127.0.0.1');
        mockReply.statusCode = 200;
        mockReply.body = null;
    });

    afterEach(() => {
        resetRateLimit(testUserId);
        resetRateLimit('127.0.0.1');
    });

    describe('resetRateLimit()', () => {
        it('should reset rate limit for an identifier', () => {
            resetRateLimit(testUserId);
            const stats = getRateLimitStats(testUserId);
            expect(stats).toBeUndefined();
        });
    });

    describe('getRateLimitStats()', () => {
        it('should return undefined for non-existent identifier', () => {
            const stats = getRateLimitStats('non-existent');
            expect(stats).toBeUndefined();
        });
    });

    describe('rateLimitHook()', () => {
        it('should allow requests under the limit', async () => {
            const request = createMockRequest(testUserId);

            await rateLimitHook(request as any, mockReply as any);

            expect(mockReply.statusCode).toBe(200);
            expect(mockReply.body).toBeNull();
        });

        it('should track request count', async () => {
            const request = createMockRequest(testUserId);

            await rateLimitHook(request as any, mockReply as any);

            const stats = getRateLimitStats(testUserId);
            expect(stats).toBeDefined();
            expect(stats?.count).toBe(1);
        });

        it('should increment count on multiple requests', async () => {
            const request = createMockRequest(testUserId);

            await rateLimitHook(request as any, mockReply as any);
            await rateLimitHook(request as any, mockReply as any);
            await rateLimitHook(request as any, mockReply as any);

            const stats = getRateLimitStats(testUserId);
            expect(stats?.count).toBe(3);
        });

        it('should return 429 when rate limit is exceeded', async () => {
            const request = createMockRequest(testUserId);

            // Make 6 requests (limit is 5)
            for (let i = 0; i < 6; i++) {
                mockReply.statusCode = 200;
                mockReply.body = null;
                await rateLimitHook(request as any, mockReply as any);
            }

            expect(mockReply.statusCode).toBe(429);
            expect(mockReply.body).toMatchObject({
                success: false,
                error: {
                    code: 'RATE_LIMIT_EXCEEDED',
                },
            });
        });

        it('should use IP address for unauthenticated requests', async () => {
            const request = createMockRequest(undefined, '192.168.1.1');

            await rateLimitHook(request as any, mockReply as any);

            const stats = getRateLimitStats('192.168.1.1');
            expect(stats).toBeDefined();
            expect(stats?.count).toBe(1);
        });

        it('should track different users separately', async () => {
            const request1 = createMockRequest('user-1');
            const request2 = createMockRequest('user-2');

            await rateLimitHook(request1 as any, mockReply as any);
            await rateLimitHook(request1 as any, mockReply as any);
            await rateLimitHook(request2 as any, mockReply as any);

            const stats1 = getRateLimitStats('user-1');
            const stats2 = getRateLimitStats('user-2');

            expect(stats1?.count).toBe(2);
            expect(stats2?.count).toBe(1);
        });
    });
});
