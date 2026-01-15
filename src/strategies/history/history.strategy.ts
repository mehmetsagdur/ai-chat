import type { Message } from '@prisma/client';

export interface HistoryResult {
    messages: Message[];
    total: number;
    isLimited: boolean;
}

/**
 * History Strategy Interface
 * Defines the contract for different message history retrieval strategies.
 */
export interface IHistoryStrategy {
    getHistory(chatId: string): Promise<HistoryResult>;
}
