import type { ICompletionStrategy } from './completion.strategy.js';
import { SSEStrategy } from './sse.strategy.js';
import { JsonStrategy } from './json.strategy.js';
import { featureFlagManager } from '../../core/feature-flags/index.js';
import { logger } from '../../core/logger/index.js';

/**
 * Strategy Factory - Creates appropriate completion strategy based on feature flags.
 * Implements Factory Pattern combined with Strategy Pattern.
 */
export class CompletionStrategyFactory {
    private sseStrategy: SSEStrategy;
    private jsonStrategy: JsonStrategy;

    constructor() {
        this.sseStrategy = new SSEStrategy();
        this.jsonStrategy = new JsonStrategy();
    }

    /**
     * Get the appropriate strategy based on STREAMING_ENABLED feature flag.
     */
    getStrategy(): ICompletionStrategy {
        const isStreaming = featureFlagManager.isStreamingEnabled();

        logger.debug('Selecting completion strategy', {
            isStreaming,
            strategy: isStreaming ? 'SSE' : 'JSON',
        });

        return isStreaming ? this.sseStrategy : this.jsonStrategy;
    }
}
