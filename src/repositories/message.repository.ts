import type { PrismaClient, Message } from '@prisma/client';
import { BaseRepository } from './base.repository.js';

/**
 * Message Repository - Database abstraction for Message model.
 */
export class MessageRepository extends BaseRepository {
    constructor(prisma: PrismaClient) {
        super(prisma);
    }

    async findById(id: string): Promise<Message | null> {
        return this.prisma.message.findUnique({
            where: { id },
        });
    }

    async findByChatId(chatId: string): Promise<Message[]> {
        return this.prisma.message.findMany({
            where: { chatId },
            orderBy: { createdAt: 'asc' },
        });
    }

    async findByChatIdLimited(chatId: string, limit: number): Promise<Message[]> {
        return this.prisma.message.findMany({
            where: { chatId },
            orderBy: { createdAt: 'desc' },
            take: limit,
        }).then(messages => messages.reverse()); // Reverse to get chronological order
    }

    async create(data: {
        chatId: string;
        role: string;
        content: string;
    }): Promise<Message> {
        return this.prisma.message.create({
            data,
        });
    }

    async createMany(
        messages: Array<{ chatId: string; role: string; content: string }>
    ): Promise<number> {
        const result = await this.prisma.message.createMany({
            data: messages,
        });
        return result.count;
    }

    async countByChatId(chatId: string): Promise<number> {
        return this.prisma.message.count({
            where: { chatId },
        });
    }
}
