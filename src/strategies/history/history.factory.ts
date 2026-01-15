import type { IHistoryStrategy } from './history.strategy.js';
import { FullHistoryStrategy } from './full-history.strategy.js';
import { LimitedHistoryStrategy } from './limited-history.strategy.js';
import { MessageRepository } from '../../repositories/index.js';
import { featureFlagManager } from '../../core/feature-flags/index.js';
import { logger } from '../../core/logger/index.js';

/**
 * History Strategy Factory
 * Creates appropriate history strategy based on CHAT_HISTORY_ENABLED feature flag.
 * Implements Factory Pattern combined with Strategy Pattern.
 */
export class HistoryStrategyFactory {
    private fullHistoryStrategy: FullHistoryStrategy;
    private limitedHistoryStrategy: LimitedHistoryStrategy;

    constructor(messageRepository: MessageRepository) {
        this.fullHistoryStrategy = new FullHistoryStrategy(messageRepository);
        this.limitedHistoryStrategy = new LimitedHistoryStrategy(messageRepository);
    }

    /**
     * Get the appropriate strategy based on CHAT_HISTORY_ENABLED feature flag.
     */
    getStrategy(): IHistoryStrategy {
        const isFullHistory = featureFlagManager.isChatHistoryEnabled();

        logger.debug('Selecting history strategy', {
            isFullHistory,
            strategy: isFullHistory ? 'FullHistory' : 'LimitedHistory',
        });

        return isFullHistory ? this.fullHistoryStrategy : this.limitedHistoryStrategy;
    }
}
