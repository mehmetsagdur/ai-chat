import type { Chat } from '@prisma/client';
import { ChatRepository, type PaginatedResult } from '../repositories/index.js';
import { featureFlagManager } from '../core/feature-flags/index.js';
import { logger } from '../core/logger/index.js';

export interface ChatListResponse extends PaginatedResult<Chat> { }

/**
 * Chat Service - Business logic for chat operations.
 * Implements Service Pattern with DI.
 */
export class ChatService {
    private chatRepository: ChatRepository;

    constructor(chatRepository: ChatRepository) {
        this.chatRepository = chatRepository;
    }

    /**
     * Get paginated list of chats for a user.
     * Pagination limit is controlled by PAGINATION_LIMIT feature flag.
     */
    async getChats(userId: string, cursor?: string): Promise<ChatListResponse> {
        const limit = featureFlagManager.getPaginationLimit();

        logger.debug('Fetching chats', {
            userId,
            limit,
            cursor,
        });

        const result = await this.chatRepository.findByUserId(userId, {
            limit,
            cursor,
        });

        logger.debug('Chats fetched', {
            userId,
            count: result.items.length,
            total: result.total,
            hasMore: result.hasMore,
        });

        return result;
    }

    /**
     * Get a specific chat by ID, ensuring user ownership.
     */
    async getChatById(chatId: string, userId: string): Promise<Chat | null> {
        return this.chatRepository.findByIdWithUser(chatId, userId);
    }

    /**
     * Create a new chat.
     */
    async createChat(userId: string, title: string): Promise<Chat> {
        logger.info('Creating chat', { userId, title });
        return this.chatRepository.create({ userId, title });
    }
}
