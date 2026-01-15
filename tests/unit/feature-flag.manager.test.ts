import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock the configService
vi.mock('../../src/core/config/index.js', () => ({
    configService: {
        getFeatureFlag: vi.fn((flag: string) => {
            const flags: Record<string, boolean | number> = {
                STREAMING_ENABLED: true,
                PAGINATION_LIMIT: 20,
                AI_TOOLS_ENABLED: true,
                CHAT_HISTORY_ENABLED: true,
                RATE_LIMIT_PER_MINUTE: 60,
            };
            return flags[flag];
        }),
        getAllFeatureFlags: vi.fn(() => ({
            STREAMING_ENABLED: true,
            PAGINATION_LIMIT: 20,
            AI_TOOLS_ENABLED: true,
            CHAT_HISTORY_ENABLED: true,
            RATE_LIMIT_PER_MINUTE: 60,
        })),
        reload: vi.fn(),
    },
}));

describe('FeatureFlagManager', () => {
    let featureFlagManager: typeof import('../../src/core/feature-flags/feature-flag.manager.js').featureFlagManager;

    beforeEach(async () => {
        const module = await import('../../src/core/feature-flags/feature-flag.manager.js');
        featureFlagManager = module.featureFlagManager;
    });

    describe('isEnabled()', () => {
        it('should return true for STREAMING_ENABLED', () => {
            const result = featureFlagManager.isEnabled('STREAMING_ENABLED');
            expect(result).toBe(true);
        });

        it('should return true for AI_TOOLS_ENABLED', () => {
            const result = featureFlagManager.isEnabled('AI_TOOLS_ENABLED');
            expect(result).toBe(true);
        });

        it('should return true for CHAT_HISTORY_ENABLED', () => {
            const result = featureFlagManager.isEnabled('CHAT_HISTORY_ENABLED');
            expect(result).toBe(true);
        });
    });

    describe('convenience methods', () => {
        it('isStreamingEnabled() should return boolean', () => {
            const result = featureFlagManager.isStreamingEnabled();
            expect(typeof result).toBe('boolean');
        });

        it('getPaginationLimit() should return number', () => {
            const result = featureFlagManager.getPaginationLimit();
            expect(typeof result).toBe('number');
            expect(result).toBe(20);
        });

        it('isAIToolsEnabled() should return boolean', () => {
            const result = featureFlagManager.isAIToolsEnabled();
            expect(typeof result).toBe('boolean');
        });

        it('isChatHistoryEnabled() should return boolean', () => {
            const result = featureFlagManager.isChatHistoryEnabled();
            expect(typeof result).toBe('boolean');
        });

        it('getRateLimitPerMinute() should return number', () => {
            const result = featureFlagManager.getRateLimitPerMinute();
            expect(typeof result).toBe('number');
            expect(result).toBe(60);
        });
    });

    describe('getAll()', () => {
        it('should return all feature flags', () => {
            const flags = featureFlagManager.getAll();
            expect(flags).toHaveProperty('STREAMING_ENABLED');
            expect(flags).toHaveProperty('PAGINATION_LIMIT');
            expect(flags).toHaveProperty('AI_TOOLS_ENABLED');
            expect(flags).toHaveProperty('CHAT_HISTORY_ENABLED');
            expect(flags).toHaveProperty('RATE_LIMIT_PER_MINUTE');
        });
    });
});
