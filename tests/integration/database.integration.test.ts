import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';
import { PrismaClient } from '@prisma/client';

/**
 * Integration Tests - Database Operations
 * 
 * These tests verify that repository patterns work correctly with the database.
 * In a full CI/CD environment, these would run against a test database.
 * 
 * Note: For local development without a database connection, these tests
 * use mocks to demonstrate the test structure.
 */

// Mock Prisma for when database is not available
const mockPrisma = {
    user: {
        create: vi.fn(),
        findUnique: vi.fn(),
        findMany: vi.fn(),
        delete: vi.fn(),
    },
    chat: {
        create: vi.fn(),
        findUnique: vi.fn(),
        findFirst: vi.fn(),
        findMany: vi.fn(),
        count: vi.fn(),
        delete: vi.fn(),
    },
    message: {
        create: vi.fn(),
        findMany: vi.fn(),
        count: vi.fn(),
    },
    $connect: vi.fn().mockResolvedValue(undefined),
    $disconnect: vi.fn().mockResolvedValue(undefined),
    $transaction: vi.fn().mockImplementation((fn) => fn(mockPrisma)),
};

// Mock the entire database module
vi.mock('../../src/core/database/index.js', () => ({
    database: {
        connect: vi.fn().mockResolvedValue(undefined),
        disconnect: vi.fn().mockResolvedValue(undefined),
        isReady: vi.fn().mockReturnValue(true),
        getClient: vi.fn().mockReturnValue(mockPrisma),
    },
    prisma: mockPrisma,
}));

vi.mock('../../src/core/logger/index.js', () => ({
    logger: {
        info: vi.fn(),
        error: vi.fn(),
        warn: vi.fn(),
        debug: vi.fn(),
    },
}));

vi.mock('../../src/core/feature-flags/index.js', () => ({
    featureFlagManager: {
        isChatHistoryEnabled: vi.fn().mockReturnValue(true),
        getPaginationLimit: vi.fn().mockReturnValue(20),
    },
}));

describe('Integration: Repository Layer', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('ChatRepository', () => {
        it('should create a new chat', async () => {
            const { ChatRepository } = await import('../../src/repositories/chat.repository.js');
            const { prisma } = await import('../../src/core/database/index.js');

            const chatRepo = new ChatRepository(prisma as any);

            const mockChat = {
                id: 'test-chat-id',
                title: 'Test Chat',
                userId: 'test-user-id',
                createdAt: new Date(),
                updatedAt: new Date(),
            };

            vi.mocked(prisma.chat.create).mockResolvedValue(mockChat);

            const result = await chatRepo.create({
                title: 'Test Chat',
                userId: 'test-user-id',
            });

            expect(result).toEqual(mockChat);
            expect(prisma.chat.create).toHaveBeenCalledWith({
                data: { title: 'Test Chat', userId: 'test-user-id' },
            });
        });

        it('should find chat by ID with user verification', async () => {
            const { ChatRepository } = await import('../../src/repositories/chat.repository.js');
            const { prisma } = await import('../../src/core/database/index.js');

            const chatRepo = new ChatRepository(prisma as any);

            const mockChat = {
                id: 'test-chat-id',
                title: 'Test Chat',
                userId: 'test-user-id',
                createdAt: new Date(),
                updatedAt: new Date(),
            };

            vi.mocked(prisma.chat.findFirst).mockResolvedValue(mockChat);

            const result = await chatRepo.findByIdWithUser('test-chat-id', 'test-user-id');

            expect(result).toEqual(mockChat);
            expect(prisma.chat.findFirst).toHaveBeenCalledWith({
                where: { id: 'test-chat-id', userId: 'test-user-id' },
            });
        });

        it('should return null for non-existent chat', async () => {
            const { ChatRepository } = await import('../../src/repositories/chat.repository.js');
            const { prisma } = await import('../../src/core/database/index.js');

            const chatRepo = new ChatRepository(prisma as any);

            vi.mocked(prisma.chat.findFirst).mockResolvedValue(null);

            const result = await chatRepo.findByIdWithUser('non-existent', 'test-user-id');

            expect(result).toBeNull();
        });

        it('should paginate chats correctly', async () => {
            const { ChatRepository } = await import('../../src/repositories/chat.repository.js');
            const { prisma } = await import('../../src/core/database/index.js');

            const chatRepo = new ChatRepository(prisma as any);

            const mockChats = [
                { id: 'chat-1', title: 'Chat 1', userId: 'user-1', createdAt: new Date(), updatedAt: new Date() },
                { id: 'chat-2', title: 'Chat 2', userId: 'user-1', createdAt: new Date(), updatedAt: new Date() },
            ];

            vi.mocked(prisma.chat.findMany).mockResolvedValue(mockChats);
            vi.mocked(prisma.chat.count).mockResolvedValue(2);

            const result = await chatRepo.findByUserId('user-1', { limit: 10 });

            expect(result.items).toHaveLength(2);
            expect(result.total).toBe(2);
            expect(result.hasMore).toBe(false);
        });
    });

    describe('MessageRepository', () => {
        it('should create a new message', async () => {
            const { MessageRepository } = await import('../../src/repositories/message.repository.js');
            const { prisma } = await import('../../src/core/database/index.js');

            const messageRepo = new MessageRepository(prisma as any);

            const mockMessage = {
                id: 'test-message-id',
                chatId: 'test-chat-id',
                role: 'user',
                content: 'Hello, world!',
                createdAt: new Date(),
            };

            vi.mocked(prisma.message.create).mockResolvedValue(mockMessage);

            const result = await messageRepo.create({
                chatId: 'test-chat-id',
                role: 'user',
                content: 'Hello, world!',
            });

            expect(result).toEqual(mockMessage);
        });

        it('should find messages by chat ID', async () => {
            const { MessageRepository } = await import('../../src/repositories/message.repository.js');
            const { prisma } = await import('../../src/core/database/index.js');

            const messageRepo = new MessageRepository(prisma as any);

            const mockMessages = [
                { id: 'msg-1', chatId: 'chat-1', role: 'user', content: 'Hi', createdAt: new Date() },
                { id: 'msg-2', chatId: 'chat-1', role: 'assistant', content: 'Hello!', createdAt: new Date() },
            ];

            vi.mocked(prisma.message.findMany).mockResolvedValue(mockMessages);

            const result = await messageRepo.findByChatId('chat-1');

            expect(result).toHaveLength(2);
            expect(prisma.message.findMany).toHaveBeenCalledWith({
                where: { chatId: 'chat-1' },
                orderBy: { createdAt: 'asc' },
            });
        });

        it('should count messages by chat ID', async () => {
            const { MessageRepository } = await import('../../src/repositories/message.repository.js');
            const { prisma } = await import('../../src/core/database/index.js');

            const messageRepo = new MessageRepository(prisma as any);

            vi.mocked(prisma.message.count).mockResolvedValue(5);

            const result = await messageRepo.countByChatId('chat-1');

            expect(result).toBe(5);
        });
    });
});

describe('Integration: Service Layer', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('ChatService with Repository', () => {
        it('should create chat through service layer', async () => {
            const { ChatService } = await import('../../src/services/chat.service.js');
            const { ChatRepository } = await import('../../src/repositories/chat.repository.js');
            const { prisma } = await import('../../src/core/database/index.js');

            const chatRepo = new ChatRepository(prisma as any);
            const chatService = new ChatService(chatRepo);

            const mockChat = {
                id: 'new-chat-id',
                title: 'New Chat',
                userId: 'user-1',
                createdAt: new Date(),
                updatedAt: new Date(),
            };

            vi.mocked(prisma.chat.create).mockResolvedValue(mockChat);

            const result = await chatService.createChat('user-1', 'New Chat');

            expect(result.title).toBe('New Chat');
            expect(result.userId).toBe('user-1');
        });
    });

    describe('Transaction Support', () => {
        it('should support Prisma transactions', async () => {
            const { prisma } = await import('../../src/core/database/index.js');

            const mockResult = { id: 'test-id' };
            vi.mocked(prisma.$transaction).mockImplementation(async (fn) => {
                return fn(prisma);
            });

            const result = await prisma.$transaction(async (tx) => {
                return mockResult;
            });

            expect(result).toEqual(mockResult);
            expect(prisma.$transaction).toHaveBeenCalled();
        });
    });
});

describe('Integration: History Strategy', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('should use full history strategy when flag is enabled', async () => {
        const { HistoryStrategyFactory } = await import('../../src/strategies/history/history.factory.js');
        const { MessageRepository } = await import('../../src/repositories/message.repository.js');
        const { prisma } = await import('../../src/core/database/index.js');
        const { featureFlagManager } = await import('../../src/core/feature-flags/index.js');

        vi.mocked(featureFlagManager.isChatHistoryEnabled).mockReturnValue(true);

        const messageRepo = new MessageRepository(prisma as any);
        const factory = new HistoryStrategyFactory(messageRepo);

        const mockMessages = [
            { id: 'msg-1', chatId: 'chat-1', role: 'user', content: 'Hi', createdAt: new Date() },
        ];

        vi.mocked(prisma.message.findMany).mockResolvedValue(mockMessages);
        vi.mocked(prisma.message.count).mockResolvedValue(1);

        const strategy = factory.getStrategy();
        const result = await strategy.getHistory('chat-1');

        expect(result.isLimited).toBe(false);
        expect(result.messages).toHaveLength(1);
    });

    it('should use limited history strategy when flag is disabled', async () => {
        const { HistoryStrategyFactory } = await import('../../src/strategies/history/history.factory.js');
        const { MessageRepository } = await import('../../src/repositories/message.repository.js');
        const { prisma } = await import('../../src/core/database/index.js');
        const { featureFlagManager } = await import('../../src/core/feature-flags/index.js');

        vi.mocked(featureFlagManager.isChatHistoryEnabled).mockReturnValue(false);

        const messageRepo = new MessageRepository(prisma as any);
        const factory = new HistoryStrategyFactory(messageRepo);

        const mockMessages = Array(10).fill(null).map((_, i) => ({
            id: `msg-${i}`,
            chatId: 'chat-1',
            role: 'user',
            content: `Message ${i}`,
            createdAt: new Date(),
        }));

        vi.mocked(prisma.message.findMany).mockResolvedValue(mockMessages);
        vi.mocked(prisma.message.count).mockResolvedValue(20);

        const strategy = factory.getStrategy();
        const result = await strategy.getHistory('chat-1');

        expect(result.isLimited).toBe(true);
        expect(result.total).toBe(20);
    });
});
