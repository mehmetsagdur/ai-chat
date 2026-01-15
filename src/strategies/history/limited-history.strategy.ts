import type { IHistoryStrategy, HistoryResult } from './history.strategy.js';
import { MessageRepository } from '../../repositories/index.js';
import { logger } from '../../core/logger/index.js';

const DEFAULT_LIMIT = 10;

/**
 * Limited History Strategy
 * Returns only the last N messages for a chat.
 * Used when CHAT_HISTORY_ENABLED = false.
 */
export class LimitedHistoryStrategy implements IHistoryStrategy {
    private limit: number;

    constructor(
        private messageRepository: MessageRepository,
        limit: number = DEFAULT_LIMIT
    ) {
        this.limit = limit;
    }

    async getHistory(chatId: string): Promise<HistoryResult> {
        logger.debug('Executing Limited History Strategy', { chatId, limit: this.limit });

        const [messages, total] = await Promise.all([
            this.messageRepository.findByChatIdLimited(chatId, this.limit),
            this.messageRepository.countByChatId(chatId),
        ]);

        return {
            messages,
            total,
            isLimited: total > this.limit,
        };
    }
}
