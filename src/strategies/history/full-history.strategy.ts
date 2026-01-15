import type { IHistoryStrategy, HistoryResult } from './history.strategy.js';
import { MessageRepository } from '../../repositories/index.js';
import { logger } from '../../core/logger/index.js';

/**
 * Full History Strategy
 * Returns complete message history for a chat.
 * Used when CHAT_HISTORY_ENABLED = true.
 */
export class FullHistoryStrategy implements IHistoryStrategy {
    constructor(private messageRepository: MessageRepository) { }

    async getHistory(chatId: string): Promise<HistoryResult> {
        logger.debug('Executing Full History Strategy', { chatId });

        const [messages, total] = await Promise.all([
            this.messageRepository.findByChatId(chatId),
            this.messageRepository.countByChatId(chatId),
        ]);

        return {
            messages,
            total,
            isLimited: false,
        };
    }
}
