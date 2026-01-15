import { describe, it, expect, vi } from 'vitest';
import { CompletionStrategyFactory } from '../../src/strategies/completion/strategy.factory.js';
import { SSEStrategy } from '../../src/strategies/completion/sse.strategy.js';
import { JsonStrategy } from '../../src/strategies/completion/json.strategy.js';

// Mock the dependencies
vi.mock('../../src/core/feature-flags/index.js', () => ({
    featureFlagManager: {
        isStreamingEnabled: vi.fn(),
    },
}));

vi.mock('../../src/core/logger/index.js', () => ({
    logger: {
        debug: vi.fn(),
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn(),
    },
}));

describe('CompletionStrategyFactory', () => {
    describe('getStrategy()', () => {
        it('should return SSEStrategy when streaming is enabled', async () => {
            const { featureFlagManager } = await import('../../src/core/feature-flags/index.js');
            vi.mocked(featureFlagManager.isStreamingEnabled).mockReturnValue(true);

            const factory = new CompletionStrategyFactory();
            const strategy = factory.getStrategy();

            expect(strategy).toBeInstanceOf(SSEStrategy);
        });

        it('should return JsonStrategy when streaming is disabled', async () => {
            const { featureFlagManager } = await import('../../src/core/feature-flags/index.js');
            vi.mocked(featureFlagManager.isStreamingEnabled).mockReturnValue(false);

            const factory = new CompletionStrategyFactory();
            const strategy = factory.getStrategy();

            expect(strategy).toBeInstanceOf(JsonStrategy);
        });

        it('should check streaming flag on each call', async () => {
            const { featureFlagManager } = await import('../../src/core/feature-flags/index.js');
            const factory = new CompletionStrategyFactory();

            // First call with streaming enabled
            vi.mocked(featureFlagManager.isStreamingEnabled).mockReturnValue(true);
            const strategy1 = factory.getStrategy();
            expect(strategy1).toBeInstanceOf(SSEStrategy);

            // Second call with streaming disabled
            vi.mocked(featureFlagManager.isStreamingEnabled).mockReturnValue(false);
            const strategy2 = factory.getStrategy();
            expect(strategy2).toBeInstanceOf(JsonStrategy);
        });
    });
});

describe('SSEStrategy', () => {
    it('should be instantiable', () => {
        const strategy = new SSEStrategy();
        expect(strategy).toBeInstanceOf(SSEStrategy);
    });

    it('should have execute method', () => {
        const strategy = new SSEStrategy();
        expect(typeof strategy.execute).toBe('function');
    });
});

describe('JsonStrategy', () => {
    it('should be instantiable', () => {
        const strategy = new JsonStrategy();
        expect(strategy).toBeInstanceOf(JsonStrategy);
    });

    it('should have execute method', () => {
        const strategy = new JsonStrategy();
        expect(typeof strategy.execute).toBe('function');
    });
});
