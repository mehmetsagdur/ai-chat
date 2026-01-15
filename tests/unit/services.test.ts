import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
    createMockFactory,
    faker,
    ChatFixture,
    MessageFixture,
    UserFixture,
} from '../fixtures/index.js';

// Mock dependencies
vi.mock('../../src/core/database/index.js', () => ({
    prisma: {
        chat: {
            findMany: vi.fn(),
            findFirst: vi.fn(),
            findUnique: vi.fn(),
            create: vi.fn(),
            count: vi.fn(),
            delete: vi.fn(),
        },
    },
}));

vi.mock('../../src/core/feature-flags/index.js', () => ({
    featureFlagManager: {
        getPaginationLimit: vi.fn().mockReturnValue(20),
    },
}));

vi.mock('../../src/core/logger/index.js', () => ({
    logger: {
        debug: vi.fn(),
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn(),
    },
}));

describe('ChatService', () => {
    // Fixtures
    const userFixture = createMockFactory(UserFixture);
    const chatFixture = createMockFactory(ChatFixture);

    let chatService: any;
    let chatRepository: any;
    let prisma: any;

    beforeEach(async () => {
        vi.clearAllMocks();

        const { prisma: prismaMock } = await import('../../src/core/database/index.js');
        prisma = prismaMock;

        // Create repository and service
        const { ChatRepository } = await import('../../src/repositories/index.js');
        const { ChatService } = await import('../../src/services/index.js');

        chatRepository = new ChatRepository(prisma as any);
        chatService = new ChatService(chatRepository);
    });

    describe('getChats', () => {
        it('should return paginated chats for user', async () => {
            const user = userFixture.one();
            const mockChats = chatFixture.many(3, { userId: user.id });

            vi.mocked(prisma.chat.findMany).mockResolvedValue(mockChats);
            vi.mocked(prisma.chat.count).mockResolvedValue(3);

            const result = await chatService.getChats(user.id);

            expect(result.items).toHaveLength(3);
            expect(result.total).toBe(3);
            expect(prisma.chat.findMany).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: { userId: user.id },
                    orderBy: { createdAt: 'desc' },
                })
            );
        });

        it('should return empty array when user has no chats', async () => {
            const user = userFixture.one();

            vi.mocked(prisma.chat.findMany).mockResolvedValue([]);
            vi.mocked(prisma.chat.count).mockResolvedValue(0);

            const result = await chatService.getChats(user.id);

            expect(result.items).toHaveLength(0);
            expect(result.total).toBe(0);
            expect(result.hasMore).toBe(false);
        });

        it('should support cursor-based pagination', async () => {
            const user = userFixture.one();
            const mockChats = chatFixture.many(2, { userId: user.id });
            const cursor = faker.string.uuid();

            vi.mocked(prisma.chat.findMany).mockResolvedValue(mockChats);
            vi.mocked(prisma.chat.count).mockResolvedValue(10);

            const result = await chatService.getChats(user.id, cursor);

            expect(result.items).toHaveLength(2);
            expect(prisma.chat.findMany).toHaveBeenCalledWith(
                expect.objectContaining({
                    cursor: { id: cursor },
                    skip: 1,
                })
            );
        });

        it('should indicate hasMore when more items exist', async () => {
            const user = userFixture.one();
            // Return 21 items (limit + 1) to indicate more exist
            const mockChats = chatFixture.many(21, { userId: user.id });

            vi.mocked(prisma.chat.findMany).mockResolvedValue(mockChats);
            vi.mocked(prisma.chat.count).mockResolvedValue(50);

            const result = await chatService.getChats(user.id);

            expect(result.hasMore).toBe(true);
            expect(result.items).toHaveLength(20); // Should be trimmed to limit
        });
    });

    describe('getChatById', () => {
        it('should return chat when found and belongs to user', async () => {
            const user = userFixture.one();
            const mockChat = chatFixture.one({ userId: user.id });

            vi.mocked(prisma.chat.findFirst).mockResolvedValue(mockChat);

            const result = await chatService.getChatById(mockChat.id, user.id);

            expect(result).toEqual(mockChat);
            expect(prisma.chat.findFirst).toHaveBeenCalledWith({
                where: { id: mockChat.id, userId: user.id },
            });
        });

        it('should return null when chat not found', async () => {
            const user = userFixture.one();
            const chatId = faker.string.uuid();

            vi.mocked(prisma.chat.findFirst).mockResolvedValue(null);

            const result = await chatService.getChatById(chatId, user.id);

            expect(result).toBeNull();
        });

        it('should return null when chat belongs to different user', async () => {
            const user = userFixture.one();
            const otherUser = userFixture.one();
            const mockChat = chatFixture.one({ userId: otherUser.id });

            vi.mocked(prisma.chat.findFirst).mockResolvedValue(null);

            const result = await chatService.getChatById(mockChat.id, user.id);

            expect(result).toBeNull();
        });
    });

    describe('createChat', () => {
        it('should create a new chat', async () => {
            const user = userFixture.one();
            const title = faker.lorem.sentence();
            const mockChat = chatFixture.one({ userId: user.id, title });

            vi.mocked(prisma.chat.create).mockResolvedValue(mockChat);

            const result = await chatService.createChat(user.id, title);

            expect(result).toEqual(mockChat);
            expect(prisma.chat.create).toHaveBeenCalledWith({
                data: { userId: user.id, title },
            });
        });

        it('should create chat with proper timestamps', async () => {
            const user = userFixture.one();
            const title = faker.lorem.sentence();
            const mockChat = chatFixture.one({ userId: user.id, title });

            vi.mocked(prisma.chat.create).mockResolvedValue(mockChat);

            const result = await chatService.createChat(user.id, title);

            expect(result.createdAt).toBeDefined();
            expect(result.updatedAt).toBeDefined();
        });
    });
});

describe('MessageService', () => {
    const chatFixture = createMockFactory(ChatFixture);
    const messageFixture = createMockFactory(MessageFixture);

    let messageService: any;
    let messageRepository: any;
    let prisma: any;

    beforeEach(async () => {
        vi.clearAllMocks();

        const { prisma: prismaMock } = await import('../../src/core/database/index.js');
        prisma = prismaMock;

        // Re-mock needed prisma methods
        (prisma as any).message = {
            findMany: vi.fn(),
            create: vi.fn(),
            count: vi.fn(),
        };

        const { MessageRepository } = await import('../../src/repositories/index.js');
        const { MessageService } = await import('../../src/services/index.js');

        messageRepository = new MessageRepository(prisma as any);
        messageService = new MessageService(messageRepository);
    });

    describe('getHistory', () => {
        it('should return full history when CHAT_HISTORY_ENABLED is true', async () => {
            const { featureFlagManager } = await import('../../src/core/feature-flags/index.js');
            vi.mocked(featureFlagManager as any).isChatHistoryEnabled = vi.fn().mockReturnValue(true);

            const chat = chatFixture.one();
            const mockMessages = messageFixture.many(15, { chatId: chat.id });

            vi.mocked(prisma.message.findMany).mockResolvedValue(mockMessages);
            vi.mocked(prisma.message.count).mockResolvedValue(15);

            const result = await messageService.getHistory(chat.id);

            expect(result.messages).toHaveLength(15);
            expect(result.total).toBe(15);
            expect(result.isLimited).toBe(false);
        });
    });

    describe('addMessage', () => {
        it('should add a user message', async () => {
            const chat = chatFixture.one();
            const content = faker.lorem.paragraph();
            const mockMessage = messageFixture.one({
                chatId: chat.id,
                role: 'user',
                content,
            });

            vi.mocked(prisma.message.create).mockResolvedValue(mockMessage);

            const result = await messageService.addMessage(chat.id, 'user', content);

            expect(result.role).toBe('user');
            expect(result.content).toBe(content);
            expect(result.chatId).toBe(chat.id);
        });

        it('should add an assistant message', async () => {
            const chat = chatFixture.one();
            const content = faker.lorem.paragraph();
            const mockMessage = messageFixture.one({
                chatId: chat.id,
                role: 'assistant',
                content,
            });

            vi.mocked(prisma.message.create).mockResolvedValue(mockMessage);

            const result = await messageService.addMessage(chat.id, 'assistant', content);

            expect(result.role).toBe('assistant');
            expect(result.content).toBe(content);
        });
    });
});
