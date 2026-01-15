import type { Message } from '@prisma/client';
import { MessageRepository } from '../repositories/index.js';
import { logger } from '../core/logger/index.js';
import { HistoryStrategyFactory } from '../strategies/history/history.factory.js';
import type { HistoryResult } from '../strategies/history/history.strategy.js';

export interface MessageHistoryResponse extends HistoryResult { }

/**
 * Message Service - Business logic for message operations.
 * History behavior is controlled by CHAT_HISTORY_ENABLED feature flag via Strategy Pattern.
 */
export class MessageService {
    private messageRepository: MessageRepository;
    private historyStrategyFactory: HistoryStrategyFactory;

    constructor(messageRepository: MessageRepository) {
        this.messageRepository = messageRepository;
        this.historyStrategyFactory = new HistoryStrategyFactory(messageRepository);
    }

    /**
     * Get message history for a chat.
     * Full history or limited based on CHAT_HISTORY_ENABLED flag.
     * Uses Strategy Pattern for clean implementation.
     */
    async getHistory(chatId: string): Promise<MessageHistoryResponse> {
        logger.debug('Fetching message history', { chatId });

        // Get appropriate strategy and execute
        const strategy = this.historyStrategyFactory.getStrategy();
        const result = await strategy.getHistory(chatId);

        logger.debug('Message history fetched', {
            chatId,
            messageCount: result.messages.length,
            total: result.total,
            isLimited: result.isLimited,
        });

        return result;
    }

    /**
     * Add a new message to a chat.
     */
    async addMessage(
        chatId: string,
        role: 'user' | 'assistant',
        content: string
    ): Promise<Message> {
        logger.debug('Adding message', { chatId, role });
        return this.messageRepository.create({ chatId, role, content });
    }
}

