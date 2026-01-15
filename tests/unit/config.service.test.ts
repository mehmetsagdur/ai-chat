import { describe, it, expect, beforeEach } from 'vitest';

// Mock environment variables before importing ConfigService
process.env.NODE_ENV = 'test';
process.env.PORT = '4000';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
process.env.JWT_SECRET = 'test-secret';
process.env.STREAMING_ENABLED = 'true';
process.env.PAGINATION_LIMIT = '30';
process.env.AI_TOOLS_ENABLED = 'false';
process.env.CHAT_HISTORY_ENABLED = 'true';
process.env.RATE_LIMIT_PER_MINUTE = '100';

describe('ConfigService', () => {
    let configService: typeof import('../../src/core/config/config.service.js').configService;

    beforeEach(async () => {
        // Clear module cache to get fresh instance
        const module = await import('../../src/core/config/config.service.js');
        configService = module.configService;
    });

    describe('get()', () => {
        it('should return correct port from environment', () => {
            const port = configService.get('port');
            expect(port).toBe(4000);
        });

        it('should return correct node environment', () => {
            const nodeEnv = configService.get('nodeEnv');
            expect(nodeEnv).toBe('test');
        });

        it('should return database URL', () => {
            const databaseUrl = configService.get('databaseUrl');
            expect(databaseUrl).toBe('postgresql://test:test@localhost:5432/test');
        });
    });

    describe('getFeatureFlag()', () => {
        it('should return STREAMING_ENABLED as boolean true', () => {
            const streamingEnabled = configService.getFeatureFlag('STREAMING_ENABLED');
            expect(streamingEnabled).toBe(true);
        });

        it('should return PAGINATION_LIMIT as number', () => {
            const paginationLimit = configService.getFeatureFlag('PAGINATION_LIMIT');
            expect(paginationLimit).toBe(30);
        });

        it('should return AI_TOOLS_ENABLED as boolean false', () => {
            const aiToolsEnabled = configService.getFeatureFlag('AI_TOOLS_ENABLED');
            expect(aiToolsEnabled).toBe(false);
        });

        it('should return RATE_LIMIT_PER_MINUTE as number', () => {
            const rateLimit = configService.getFeatureFlag('RATE_LIMIT_PER_MINUTE');
            expect(rateLimit).toBe(100);
        });
    });

    describe('getAllFeatureFlags()', () => {
        it('should return all feature flags', () => {
            const flags = configService.getAllFeatureFlags();
            expect(flags).toHaveProperty('STREAMING_ENABLED');
            expect(flags).toHaveProperty('PAGINATION_LIMIT');
            expect(flags).toHaveProperty('AI_TOOLS_ENABLED');
            expect(flags).toHaveProperty('CHAT_HISTORY_ENABLED');
            expect(flags).toHaveProperty('RATE_LIMIT_PER_MINUTE');
        });
    });

    describe('PAGINATION_LIMIT bounds', () => {
        it('should clamp pagination limit to minimum 10', async () => {
            process.env.PAGINATION_LIMIT = '5';
            await configService.reload();
            const limit = configService.getFeatureFlag('PAGINATION_LIMIT');
            expect(limit).toBeGreaterThanOrEqual(10);
        });

        it('should clamp pagination limit to maximum 100', async () => {
            process.env.PAGINATION_LIMIT = '200';
            await configService.reload();
            const limit = configService.getFeatureFlag('PAGINATION_LIMIT');
            expect(limit).toBeLessThanOrEqual(100);
        });
    });

    describe('RATE_LIMIT_PER_MINUTE bounds', () => {
        it('should clamp rate limit to minimum 10', async () => {
            process.env.RATE_LIMIT_PER_MINUTE = '5';
            await configService.reload();
            const limit = configService.getFeatureFlag('RATE_LIMIT_PER_MINUTE');
            expect(limit).toBeGreaterThanOrEqual(10);
        });

        it('should clamp rate limit to maximum 1000', async () => {
            process.env.RATE_LIMIT_PER_MINUTE = '2000';
            await configService.reload();
            const limit = configService.getFeatureFlag('RATE_LIMIT_PER_MINUTE');
            expect(limit).toBeLessThanOrEqual(1000);
        });
    });
});
