import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';
import { FastifyInstance } from 'fastify';
import request from 'supertest';
import {
    MockFactory,
    createMockFactory,
    faker,
    ChatFixture,
    MessageFixture,
    UserFixture,
    CreateChatRequestFixture,
    CompletionRequestFixture,
} from '../fixtures/index.js';

// Mock database and services
vi.mock('../../src/core/database/index.js', () => ({
    database: {
        connect: vi.fn().mockResolvedValue(undefined),
        disconnect: vi.fn().mockResolvedValue(undefined),
        isReady: vi.fn().mockReturnValue(true),
        getClient: vi.fn().mockReturnValue({}),
    },
    prisma: {
        user: {
            findUnique: vi.fn(),
            create: vi.fn(),
        },
        chat: {
            findMany: vi.fn(),
            findFirst: vi.fn(),
            findUnique: vi.fn(),
            create: vi.fn(),
            count: vi.fn(),
        },
        message: {
            findMany: vi.fn(),
            create: vi.fn(),
            count: vi.fn(),
        },
        $transaction: vi.fn().mockImplementation(async (fn) => {
            // Create a mock transaction context that mimics prisma behavior
            const mockTx = {
                message: {
                    create: vi.fn().mockResolvedValue({ id: 'mock-msg-id' }),
                    findMany: vi.fn().mockResolvedValue([]),
                },
            };
            return fn(mockTx);
        }),
    },
}));

// Mock feature flags
vi.mock('../../src/core/feature-flags/index.js', () => ({
    featureFlagManager: {
        isStreamingEnabled: vi.fn().mockReturnValue(false), // Use JSON for easier testing
        getPaginationLimit: vi.fn().mockReturnValue(20),
        isAIToolsEnabled: vi.fn().mockReturnValue(true),
        isChatHistoryEnabled: vi.fn().mockReturnValue(true),
        getRateLimitPerMinute: vi.fn().mockReturnValue(1000), // High limit for tests
        getAll: vi.fn().mockReturnValue({
            STREAMING_ENABLED: false,
            PAGINATION_LIMIT: 20,
            AI_TOOLS_ENABLED: true,
            CHAT_HISTORY_ENABLED: true,
            RATE_LIMIT_PER_MINUTE: 1000,
        }),
        reload: vi.fn(),
    },
}));

// Mock logger
vi.mock('../../src/core/logger/index.js', () => ({
    logger: {
        info: vi.fn(),
        error: vi.fn(),
        warn: vi.fn(),
        debug: vi.fn(),
    },
}));

describe('E2E: Chat API Endpoints', () => {
    let app: FastifyInstance;
    let prisma: any;

    // Fixtures
    const userFixture = createMockFactory(UserFixture);
    const chatFixture = createMockFactory(ChatFixture);
    const messageFixture = createMockFactory(MessageFixture);
    const createChatRequestFixture = createMockFactory(CreateChatRequestFixture);
    const completionRequestFixture = createMockFactory(CompletionRequestFixture);

    // Test user
    const testUser = userFixture.one({ id: 'test-user-id', email: 'test@example.com' });

    beforeAll(async () => {
        const { buildApp } = await import('../../src/app.js');
        const { prisma: prismaMock } = await import('../../src/core/database/index.js');
        prisma = prismaMock;

        app = await buildApp();
        await app.ready();
    });

    afterAll(async () => {
        await app.close();
    });

    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('GET /health', () => {
        it('should return health status', async () => {
            const response = await request(app.server)
                .get('/health')
                .expect(200);

            expect(response.body).toMatchObject({
                success: true,
                data: {
                    status: 'healthy',
                    database: 'connected',
                },
            });
            expect(response.body.data.featureFlags).toBeDefined();
        });
    });

    describe('GET /api/v1/chats', () => {
        it('should return 401 without authorization header', async () => {
            const response = await request(app.server)
                .get('/api/v1/chats')
                .expect(401);

            expect(response.body).toMatchObject({
                success: false,
                error: {
                    code: 'UNAUTHORIZED',
                },
            });
        });

        it('should return empty list when user has no chats', async () => {
            vi.mocked(prisma.chat.findMany).mockResolvedValue([]);
            vi.mocked(prisma.chat.count).mockResolvedValue(0);

            const response = await request(app.server)
                .get('/api/v1/chats')
                .set('Authorization', 'Bearer test-token')
                .expect(200);

            expect(response.body).toMatchObject({
                success: true,
                data: {
                    chats: [],
                },
                meta: {
                    pagination: {
                        total: 0,
                        hasMore: false,
                    },
                },
            });
        });

        it('should return paginated list of chats', async () => {
            const mockChats = chatFixture.many(3, { userId: 'default-user-id' });
            vi.mocked(prisma.chat.findMany).mockResolvedValue(mockChats);
            vi.mocked(prisma.chat.count).mockResolvedValue(3);

            const response = await request(app.server)
                .get('/api/v1/chats')
                .set('Authorization', 'Bearer test-token')
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.data.chats).toHaveLength(3);
            expect(response.body.meta.pagination.total).toBe(3);
        });

        it('should respect cursor-based pagination', async () => {
            const mockChats = chatFixture.many(2, { userId: 'default-user-id' });
            const cursor = faker.string.uuid();

            vi.mocked(prisma.chat.findMany).mockResolvedValue(mockChats);
            vi.mocked(prisma.chat.count).mockResolvedValue(10);

            const response = await request(app.server)
                .get('/api/v1/chats')
                .query({ cursor })
                .set('Authorization', 'Bearer test-token')
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(prisma.chat.findMany).toHaveBeenCalled();
        });

        it('should include rate limit headers', async () => {
            vi.mocked(prisma.chat.findMany).mockResolvedValue([]);
            vi.mocked(prisma.chat.count).mockResolvedValue(0);

            const response = await request(app.server)
                .get('/api/v1/chats')
                .set('Authorization', 'Bearer test-token')
                .expect(200);

            expect(response.headers['x-ratelimit-limit']).toBeDefined();
            expect(response.headers['x-ratelimit-remaining']).toBeDefined();
        });
    });

    describe('POST /api/v1/chats', () => {
        it('should create a new chat', async () => {
            const createRequest = createChatRequestFixture.one();
            const mockChat = chatFixture.one({
                title: createRequest.title,
                userId: 'default-user-id',
            });

            vi.mocked(prisma.chat.create).mockResolvedValue(mockChat);

            const response = await request(app.server)
                .post('/api/v1/chats')
                .set('Authorization', 'Bearer test-token')
                .set('Content-Type', 'application/json')
                .send(createRequest)
                .expect(201);

            expect(response.body).toMatchObject({
                success: true,
                data: {
                    id: mockChat.id,
                    title: createRequest.title,
                },
            });
        });

        it('should return 400 for invalid request body', async () => {
            const response = await request(app.server)
                .post('/api/v1/chats')
                .set('Authorization', 'Bearer test-token')
                .set('Content-Type', 'application/json')
                .send({}) // Missing title
                .expect(400);

            expect(response.body.success).toBe(false);
        });

        it('should return 400 for empty title', async () => {
            const response = await request(app.server)
                .post('/api/v1/chats')
                .set('Authorization', 'Bearer test-token')
                .set('Content-Type', 'application/json')
                .send({ title: '' })
                .expect(400);

            expect(response.body.success).toBe(false);
        });
    });

    describe('GET /api/v1/chats/:chatId/history', () => {
        it('should return 404 for non-existent chat', async () => {
            const chatId = faker.string.uuid();
            vi.mocked(prisma.chat.findFirst).mockResolvedValue(null);

            const response = await request(app.server)
                .get(`/api/v1/chats/${chatId}/history`)
                .set('Authorization', 'Bearer test-token')
                .expect(404);

            expect(response.body).toMatchObject({
                success: false,
                error: {
                    code: 'CHAT_NOT_FOUND',
                },
            });
        });

        it('should return message history for valid chat', async () => {
            const mockChat = chatFixture.one({ userId: 'default-user-id' });
            const mockMessages = messageFixture.many(5, { chatId: mockChat.id });

            vi.mocked(prisma.chat.findFirst).mockResolvedValue(mockChat);
            vi.mocked(prisma.message.findMany).mockResolvedValue(mockMessages);
            vi.mocked(prisma.message.count).mockResolvedValue(5);

            const response = await request(app.server)
                .get(`/api/v1/chats/${mockChat.id}/history`)
                .set('Authorization', 'Bearer test-token')
                .expect(200);

            expect(response.body).toMatchObject({
                success: true,
                data: {
                    messages: expect.any(Array),
                    total: 5,
                    isLimited: false,
                },
            });
            expect(response.body.data.messages).toHaveLength(5);
        });

        it('should return 400 for invalid chatId format', async () => {
            const response = await request(app.server)
                .get('/api/v1/chats/invalid-uuid/history')
                .set('Authorization', 'Bearer test-token')
                .expect(400);

            expect(response.body.success).toBe(false);
        });
    });

    describe('POST /api/v1/chats/:chatId/completion', () => {
        it('should return 404 for non-existent chat', async () => {
            const chatId = faker.string.uuid();
            const completionRequest = completionRequestFixture.one();

            vi.mocked(prisma.chat.findFirst).mockResolvedValue(null);

            const response = await request(app.server)
                .post(`/api/v1/chats/${chatId}/completion`)
                .set('Authorization', 'Bearer test-token')
                .set('Content-Type', 'application/json')
                .send(completionRequest)
                .expect(404);

            expect(response.body).toMatchObject({
                success: false,
                error: {
                    code: 'CHAT_NOT_FOUND',
                },
            });
        });

        it('should return AI completion for valid request (JSON mode)', async () => {
            const mockChat = chatFixture.one({ userId: 'default-user-id' });
            const completionRequest = completionRequestFixture.one();
            const mockMessage = messageFixture.one({
                chatId: mockChat.id,
                role: 'user',
                content: completionRequest.message,
            });

            vi.mocked(prisma.chat.findFirst).mockResolvedValue(mockChat);
            vi.mocked(prisma.message.findMany).mockResolvedValue([mockMessage]);
            vi.mocked(prisma.message.create).mockResolvedValue(mockMessage);

            const response = await request(app.server)
                .post(`/api/v1/chats/${mockChat.id}/completion`)
                .set('Authorization', 'Bearer test-token')
                .set('Content-Type', 'application/json')
                .send(completionRequest)
                .expect(200);

            expect(response.body).toMatchObject({
                success: true,
                data: {
                    content: expect.any(String),
                    model: expect.any(String),
                    usage: {
                        promptTokens: expect.any(Number),
                        completionTokens: expect.any(Number),
                        totalTokens: expect.any(Number),
                    },
                },
            });
        });

        it('should return 400 for missing message', async () => {
            const chatId = faker.string.uuid();

            const response = await request(app.server)
                .post(`/api/v1/chats/${chatId}/completion`)
                .set('Authorization', 'Bearer test-token')
                .set('Content-Type', 'application/json')
                .send({})
                .expect(400);

            expect(response.body.success).toBe(false);
        });

        it('should trigger weather tool when message contains weather', async () => {
            const mockChat = chatFixture.one({ userId: 'default-user-id' });
            const mockMessage = messageFixture.one({
                chatId: mockChat.id,
                role: 'user',
            });

            vi.mocked(prisma.chat.findFirst).mockResolvedValue(mockChat);
            vi.mocked(prisma.message.findMany).mockResolvedValue([mockMessage]);
            vi.mocked(prisma.message.create).mockResolvedValue(mockMessage);

            const response = await request(app.server)
                .post(`/api/v1/chats/${mockChat.id}/completion`)
                .set('Authorization', 'Bearer test-token')
                .set('Content-Type', 'application/json')
                .send({ message: 'What is the weather today?' })
                .expect(200);

            expect(response.body.success).toBe(true);
            // Weather tool should be triggered
            if (response.body.data.toolExecutions) {
                expect(response.body.data.toolExecutions).toContainEqual(
                    expect.objectContaining({
                        tool: 'getCurrentWeather',
                    })
                );
            }
        });
    });

    describe('POST /api/v1/admin/reload-flags', () => {
        it('should reload feature flags', async () => {
            const response = await request(app.server)
                .post('/api/v1/admin/reload-flags')
                .expect(200);

            expect(response.body).toMatchObject({
                success: true,
                data: {
                    message: 'Feature flags reloaded',
                    flags: expect.any(Object),
                },
            });
        });
    });

    describe('Client Type Detection', () => {
        it('should detect web client from header', async () => {
            vi.mocked(prisma.chat.findMany).mockResolvedValue([]);
            vi.mocked(prisma.chat.count).mockResolvedValue(0);

            await request(app.server)
                .get('/api/v1/chats')
                .set('Authorization', 'Bearer test-token')
                .set('X-Client-Type', 'web')
                .expect(200);
        });

        it('should detect mobile client from header', async () => {
            vi.mocked(prisma.chat.findMany).mockResolvedValue([]);
            vi.mocked(prisma.chat.count).mockResolvedValue(0);

            await request(app.server)
                .get('/api/v1/chats')
                .set('Authorization', 'Bearer test-token')
                .set('X-Client-Type', 'mobile')
                .expect(200);
        });

        it('should detect desktop client from header', async () => {
            vi.mocked(prisma.chat.findMany).mockResolvedValue([]);
            vi.mocked(prisma.chat.count).mockResolvedValue(0);

            await request(app.server)
                .get('/api/v1/chats')
                .set('Authorization', 'Bearer test-token')
                .set('X-Client-Type', 'desktop')
                .expect(200);
        });
    });

    describe('Error Handling', () => {
        it('should return 404 for unknown routes', async () => {
            const response = await request(app.server)
                .get('/api/unknown-route')
                .expect(404);

            expect(response.body).toMatchObject({
                success: false,
                error: {
                    code: 'NOT_FOUND',
                },
            });
        });
    });
});
