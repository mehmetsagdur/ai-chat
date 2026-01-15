import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CompletionStrategyFactory } from '../../../src/strategies/completion/strategy.factory.js';
import { featureFlagManager } from '../../../src/core/feature-flags/index.js';
import { SSEStrategy } from '../../../src/strategies/completion/sse.strategy.js';
import { JsonStrategy } from '../../../src/strategies/completion/json.strategy.js';

// Mock feature flag manager
vi.mock('../../../src/core/feature-flags/index.js', () => ({
    featureFlagManager: {
        isStreamingEnabled: vi.fn(),
    },
}));

describe('CompletionStrategyFactory', () => {
    let factory: CompletionStrategyFactory;

    beforeEach(() => {
        factory = new CompletionStrategyFactory();
        vi.clearAllMocks();
    });

    it('should return SSEStrategy when STREAMING_ENABLED is true', () => {
        // Arrange
        vi.mocked(featureFlagManager.isStreamingEnabled).mockReturnValue(true);

        // Act
        const strategy = factory.getStrategy();

        // Assert
        expect(strategy).toBeInstanceOf(SSEStrategy);
        expect(featureFlagManager.isStreamingEnabled).toHaveBeenCalled();
    });

    it('should return JsonStrategy when STREAMING_ENABLED is false', () => {
        // Arrange
        vi.mocked(featureFlagManager.isStreamingEnabled).mockReturnValue(false);

        // Act
        const strategy = factory.getStrategy();

        // Assert
        expect(strategy).toBeInstanceOf(JsonStrategy);
        expect(featureFlagManager.isStreamingEnabled).toHaveBeenCalled();
    });
});
