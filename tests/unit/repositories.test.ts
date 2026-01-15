import { describe, it, expect, vi, beforeEach } from 'vitest';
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
        user: {
            findUnique: vi.fn(),
            findFirst: vi.fn(),
            create: vi.fn(),
        },
        chat: {
            findMany: vi.fn(),
            findFirst: vi.fn(),
            findUnique: vi.fn(),
            create: vi.fn(),
            count: vi.fn(),
            delete: vi.fn(),
        },
        message: {
            findMany: vi.fn(),
            create: vi.fn(),
            count: vi.fn(),
        },
    },
}));

describe('ChatRepository', () => {
    const userFixture = createMockFactory(UserFixture);
    const chatFixture = createMockFactory(ChatFixture);

    let chatRepository: any;
    let prisma: any;

    beforeEach(async () => {
        vi.clearAllMocks();

        const { prisma: prismaMock } = await import('../../src/core/database/index.js');
        prisma = prismaMock;

        const { ChatRepository } = await import('../../src/repositories/index.js');
        chatRepository = new ChatRepository(prisma as any);
    });

    describe('findById', () => {
        it('should find chat by id', async () => {
            const mockChat = chatFixture.one();
            vi.mocked(prisma.chat.findUnique).mockResolvedValue(mockChat);

            const result = await chatRepository.findById(mockChat.id);

            expect(result).toEqual(mockChat);
            expect(prisma.chat.findUnique).toHaveBeenCalledWith({
                where: { id: mockChat.id },
            });
        });

        it('should return null for non-existent chat', async () => {
            vi.mocked(prisma.chat.findUnique).mockResolvedValue(null);

            const result = await chatRepository.findById(faker.string.uuid());

            expect(result).toBeNull();
        });
    });

    describe('findByIdWithUser', () => {
        it('should find chat by id and user id', async () => {
            const user = userFixture.one();
            const mockChat = chatFixture.one({ userId: user.id });

            vi.mocked(prisma.chat.findFirst).mockResolvedValue(mockChat);

            const result = await chatRepository.findByIdWithUser(mockChat.id, user.id);

            expect(result).toEqual(mockChat);
            expect(prisma.chat.findFirst).toHaveBeenCalledWith({
                where: { id: mockChat.id, userId: user.id },
            });
        });

        it('should return null when user does not own chat', async () => {
            const user = userFixture.one();
            const otherUser = userFixture.one();
            const mockChat = chatFixture.one({ userId: otherUser.id });

            vi.mocked(prisma.chat.findFirst).mockResolvedValue(null);

            const result = await chatRepository.findByIdWithUser(mockChat.id, user.id);

            expect(result).toBeNull();
        });
    });

    describe('findByUserId', () => {
        it('should return paginated chats for user', async () => {
            const user = userFixture.one();
            const mockChats = chatFixture.many(5, { userId: user.id });

            vi.mocked(prisma.chat.findMany).mockResolvedValue(mockChats);
            vi.mocked(prisma.chat.count).mockResolvedValue(5);

            const result = await chatRepository.findByUserId(user.id, { limit: 10 });

            expect(result.items).toHaveLength(5);
            expect(result.total).toBe(5);
            expect(result.hasMore).toBe(false);
        });

        it('should handle pagination with cursor', async () => {
            const user = userFixture.one();
            const mockChats = chatFixture.many(10, { userId: user.id });
            const cursor = mockChats[0].id;

            vi.mocked(prisma.chat.findMany).mockResolvedValue(mockChats.slice(1));
            vi.mocked(prisma.chat.count).mockResolvedValue(20);

            await chatRepository.findByUserId(user.id, { limit: 10, cursor });

            expect(prisma.chat.findMany).toHaveBeenCalledWith(
                expect.objectContaining({
                    cursor: { id: cursor },
                    skip: 1,
                })
            );
        });

        it('should set hasMore when more items exist', async () => {
            const user = userFixture.one();
            // Return limit + 1 items to indicate more exist
            const mockChats = chatFixture.many(11, { userId: user.id });

            vi.mocked(prisma.chat.findMany).mockResolvedValue(mockChats);
            vi.mocked(prisma.chat.count).mockResolvedValue(50);

            const result = await chatRepository.findByUserId(user.id, { limit: 10 });

            expect(result.hasMore).toBe(true);
            expect(result.items).toHaveLength(10); // Trimmed to limit
        });

        it('should set nextCursor when hasMore is true', async () => {
            const user = userFixture.one();
            const mockChats = chatFixture.many(11, { userId: user.id });

            vi.mocked(prisma.chat.findMany).mockResolvedValue(mockChats);
            vi.mocked(prisma.chat.count).mockResolvedValue(50);

            const result = await chatRepository.findByUserId(user.id, { limit: 10 });

            expect(result.nextCursor).toBe(mockChats[9].id);
        });
    });

    describe('create', () => {
        it('should create a new chat', async () => {
            const user = userFixture.one();
            const title = faker.lorem.sentence();
            const mockChat = chatFixture.one({ userId: user.id, title });

            vi.mocked(prisma.chat.create).mockResolvedValue(mockChat);

            const result = await chatRepository.create({ userId: user.id, title });

            expect(result).toEqual(mockChat);
            expect(prisma.chat.create).toHaveBeenCalledWith({
                data: { userId: user.id, title },
            });
        });
    });

    describe('delete', () => {
        it('should delete a chat', async () => {
            const mockChat = chatFixture.one();

            vi.mocked(prisma.chat.delete).mockResolvedValue(mockChat);

            const result = await chatRepository.delete(mockChat.id);

            expect(result).toEqual(mockChat);
            expect(prisma.chat.delete).toHaveBeenCalledWith({
                where: { id: mockChat.id },
            });
        });
    });
});

describe('MessageRepository', () => {
    const chatFixture = createMockFactory(ChatFixture);
    const messageFixture = createMockFactory(MessageFixture);

    let messageRepository: any;
    let prisma: any;

    beforeEach(async () => {
        vi.clearAllMocks();

        const { prisma: prismaMock } = await import('../../src/core/database/index.js');
        prisma = prismaMock;

        const { MessageRepository } = await import('../../src/repositories/index.js');
        messageRepository = new MessageRepository(prisma as any);
    });

    describe('findByChatId', () => {
        it('should find all messages for a chat', async () => {
            const chat = chatFixture.one();
            const mockMessages = messageFixture.many(10, { chatId: chat.id });

            vi.mocked(prisma.message.findMany).mockResolvedValue(mockMessages);

            const result = await messageRepository.findByChatId(chat.id);

            expect(result).toHaveLength(10);
            expect(prisma.message.findMany).toHaveBeenCalledWith({
                where: { chatId: chat.id },
                orderBy: { createdAt: 'asc' },
            });
        });

        it('should return empty array for chat with no messages', async () => {
            const chat = chatFixture.one();

            vi.mocked(prisma.message.findMany).mockResolvedValue([]);

            const result = await messageRepository.findByChatId(chat.id);

            expect(result).toHaveLength(0);
        });
    });

    describe('findByChatIdLimited', () => {
        it('should return limited messages', async () => {
            const chat = chatFixture.one();
            const mockMessages = messageFixture.many(5, { chatId: chat.id });

            vi.mocked(prisma.message.findMany).mockResolvedValue(mockMessages);

            const result = await messageRepository.findByChatIdLimited(chat.id, 5);

            expect(result).toHaveLength(5);
            expect(prisma.message.findMany).toHaveBeenCalledWith({
                where: { chatId: chat.id },
                orderBy: { createdAt: 'desc' },
                take: 5,
            });
        });
    });

    describe('countByChatId', () => {
        it('should return message count for chat', async () => {
            const chat = chatFixture.one();

            vi.mocked(prisma.message.count).mockResolvedValue(25);

            const result = await messageRepository.countByChatId(chat.id);

            expect(result).toBe(25);
            expect(prisma.message.count).toHaveBeenCalledWith({
                where: { chatId: chat.id },
            });
        });
    });

    describe('create', () => {
        it('should create a user message', async () => {
            const chat = chatFixture.one();
            const content = faker.lorem.paragraph();
            const mockMessage = messageFixture.one({
                chatId: chat.id,
                role: 'user',
                content,
            });

            vi.mocked(prisma.message.create).mockResolvedValue(mockMessage);

            const result = await messageRepository.create({
                chatId: chat.id,
                role: 'user',
                content,
            });

            expect(result).toEqual(mockMessage);
            expect(prisma.message.create).toHaveBeenCalledWith({
                data: { chatId: chat.id, role: 'user', content },
            });
        });

        it('should create an assistant message', async () => {
            const chat = chatFixture.one();
            const content = faker.lorem.paragraph();
            const mockMessage = messageFixture.one({
                chatId: chat.id,
                role: 'assistant',
                content,
            });

            vi.mocked(prisma.message.create).mockResolvedValue(mockMessage);

            const result = await messageRepository.create({
                chatId: chat.id,
                role: 'assistant',
                content,
            });

            expect(result.role).toBe('assistant');
        });
    });
});

describe('UserRepository', () => {
    const userFixture = createMockFactory(UserFixture);

    let userRepository: any;
    let prisma: any;

    beforeEach(async () => {
        vi.clearAllMocks();

        const { prisma: prismaMock } = await import('../../src/core/database/index.js');
        prisma = prismaMock;

        const { UserRepository } = await import('../../src/repositories/index.js');
        userRepository = new UserRepository(prisma as any);
    });

    describe('findById', () => {
        it('should find user by id', async () => {
            const mockUser = userFixture.one();

            vi.mocked(prisma.user.findUnique).mockResolvedValue(mockUser);

            const result = await userRepository.findById(mockUser.id);

            expect(result).toEqual(mockUser);
            expect(prisma.user.findUnique).toHaveBeenCalledWith({
                where: { id: mockUser.id },
            });
        });

        it('should return null for non-existent user', async () => {
            vi.mocked(prisma.user.findUnique).mockResolvedValue(null);

            const result = await userRepository.findById(faker.string.uuid());

            expect(result).toBeNull();
        });
    });

    describe('findByEmail', () => {
        it('should find user by email', async () => {
            const mockUser = userFixture.one();

            vi.mocked(prisma.user.findUnique).mockResolvedValue(mockUser);

            const result = await userRepository.findByEmail(mockUser.email);

            expect(result).toEqual(mockUser);
            expect(prisma.user.findUnique).toHaveBeenCalledWith({
                where: { email: mockUser.email },
            });
        });
    });

    describe('create', () => {
        it('should create a new user', async () => {
            const mockUser = userFixture.one();

            vi.mocked(prisma.user.create).mockResolvedValue(mockUser);

            const result = await userRepository.create({
                email: mockUser.email,
                name: mockUser.name,
            });

            expect(result).toEqual(mockUser);
        });
    });
});
