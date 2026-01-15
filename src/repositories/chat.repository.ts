import type { PrismaClient, Chat } from '@prisma/client';
import { BaseRepository } from './base.repository.js';

export interface PaginationParams {
    limit: number;
    cursor?: string;
}

export interface PaginatedResult<T> {
    items: T[];
    nextCursor: string | null;
    hasMore: boolean;
    total: number;
}

/**
 * Chat Repository - Database abstraction for Chat model.
 */
export class ChatRepository extends BaseRepository {
    constructor(prisma: PrismaClient) {
        super(prisma);
    }

    async findById(id: string): Promise<Chat | null> {
        return this.prisma.chat.findUnique({
            where: { id },
        });
    }

    async findByIdWithUser(id: string, userId: string): Promise<Chat | null> {
        return this.prisma.chat.findFirst({
            where: { id, userId },
        });
    }

    async findByUserId(
        userId: string,
        pagination: PaginationParams
    ): Promise<PaginatedResult<Chat>> {
        const { limit, cursor } = pagination;

        // Get total count
        const total = await this.prisma.chat.count({
            where: { userId },
        });

        // Build query
        const chats = await this.prisma.chat.findMany({
            where: { userId },
            orderBy: { createdAt: 'desc' },
            take: limit + 1, // Take one extra to check if there are more
            ...(cursor && {
                cursor: { id: cursor },
                skip: 1, // Skip the cursor item
            }),
        });

        const hasMore = chats.length > limit;
        const items = hasMore ? chats.slice(0, limit) : chats;
        const nextCursor = hasMore ? items[items.length - 1]?.id || null : null;

        return {
            items,
            nextCursor,
            hasMore,
            total,
        };
    }

    async create(data: { title: string; userId: string }): Promise<Chat> {
        return this.prisma.chat.create({
            data,
        });
    }

    async delete(id: string): Promise<Chat> {
        return this.prisma.chat.delete({
            where: { id },
        });
    }
}
