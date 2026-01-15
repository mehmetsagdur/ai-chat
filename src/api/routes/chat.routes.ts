import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { authHook } from '../hooks/auth.hook.js';
import { clientDetectionHook } from '../hooks/client-detection.hook.js';
import { loggingHook } from '../hooks/logging.hook.js';
import { rateLimitHook } from '../hooks/rate-limit.hook.js';
import { logger } from '../../core/logger/index.js';
import { ChatNotFoundError } from '../../errors/index.js';
import type {
    ApiResponse,
    ChatDto,
    MessageDto,
    ChatsQueryDto,
    ChatParamsDto,
    CompletionBodyDto,
    CreateChatBodyDto,
} from '../../dto/index.js';

// Validation schemas
const chatsQuerySchema = {
    type: 'object',
    properties: {
        cursor: { type: 'string' },
    },
};

const chatParamsSchema = {
    type: 'object',
    required: ['chatId'],
    properties: {
        chatId: { type: 'string', format: 'uuid' },
    },
};

const completionBodySchema = {
    type: 'object',
    required: ['message'],
    properties: {
        message: { type: 'string', minLength: 1, maxLength: 10000 },
    },
};

const createChatBodySchema = {
    type: 'object',
    required: ['title'],
    properties: {
        title: { type: 'string', minLength: 1, maxLength: 255 },
    },
};

/**
 * Chat Routes - API endpoints for chat operations.
 * Route-specific middleware applied per endpoint.
 */
export async function chatRoutes(fastify: FastifyInstance): Promise<void> {
    // Apply route-specific hooks in order
    fastify.addHook('preHandler', authHook);
    fastify.addHook('preHandler', clientDetectionHook);
    fastify.addHook('preHandler', rateLimitHook);
    fastify.addHook('preHandler', loggingHook);

    /**
     * GET /api/v1/chats - List user's chats with pagination
     */
    fastify.get<{
        Querystring: ChatsQueryDto;
    }>(
        '/',
        {
            schema: {
                querystring: chatsQuerySchema,
            },
        },
        async (request, reply) => {
            const userId = request.user!.userId;
            const cursor = request.query.cursor;

            logger.debug('GET /api/v1/chats', { userId, cursor });

            const result = await fastify.chatService.getChats(userId, cursor);

            const response: ApiResponse<{ chats: ChatDto[] }> = {
                success: true,
                data: {
                    chats: result.items.map((chat) => ({
                        id: chat.id,
                        title: chat.title,
                        userId: chat.userId,
                        createdAt: chat.createdAt.toISOString(),
                        updatedAt: chat.updatedAt.toISOString(),
                    })),
                },
                meta: {
                    pagination: {
                        total: result.total,
                        nextCursor: result.nextCursor,
                        hasMore: result.hasMore,
                    },
                },
            };

            return reply.send(response);
        }
    );

    /**
     * GET /api/v1/chats/:chatId/history - Message history for a chat
     */
    fastify.get<{
        Params: ChatParamsDto;
    }>(
        '/:chatId/history',
        {
            schema: {
                params: chatParamsSchema,
            },
        },
        async (request, reply) => {
            const userId = request.user!.userId;
            const { chatId } = request.params;

            logger.debug('GET /api/v1/chats/:chatId/history', { userId, chatId });

            // Verify chat ownership
            const chat = await fastify.chatService.getChatById(chatId, userId);
            if (!chat) {
                throw new ChatNotFoundError();
            }

            const result = await fastify.messageService.getHistory(chatId);

            const response: ApiResponse<{
                messages: MessageDto[];
                total: number;
                isLimited: boolean;
            }> = {
                success: true,
                data: {
                    messages: result.messages.map((msg) => ({
                        id: msg.id,
                        chatId: msg.chatId,
                        role: msg.role as 'user' | 'assistant',
                        content: msg.content,
                        createdAt: msg.createdAt.toISOString(),
                    })),
                    total: result.total,
                    isLimited: result.isLimited,
                },
            };

            return reply.send(response);
        }
    );

    /**
     * POST /api/v1/chats/:chatId/completion - AI completion (SSE or JSON based on feature flag)
     */
    fastify.post<{
        Params: ChatParamsDto;
        Body: CompletionBodyDto;
    }>(
        '/:chatId/completion',
        {
            schema: {
                params: chatParamsSchema,
                body: completionBodySchema,
            },
        },
        async (request, reply) => {
            const userId = request.user!.userId;
            const { chatId } = request.params;
            const { message } = request.body;

            logger.debug('POST /api/v1/chats/:chatId/completion', { userId, chatId });

            // Verify chat ownership
            const chat = await fastify.chatService.getChatById(chatId, userId);
            if (!chat) {
                throw new ChatNotFoundError();
            }

            // Process completion through service (handles SSE vs JSON strategy)
            await fastify.completionService.processCompletion(
                { chatId, message, userId },
                reply
            );
        }
    );

    /**
     * POST /api/v1/chats - Create a new chat
     */
    fastify.post<{
        Body: CreateChatBodyDto;
    }>(
        '/',
        {
            schema: {
                body: createChatBodySchema,
            },
        },
        async (request, reply) => {
            const userId = request.user!.userId;
            const { title } = request.body;

            logger.debug('POST /api/v1/chats', { userId, title });

            const chat = await fastify.chatService.createChat(userId, title);

            const response: ApiResponse<ChatDto> = {
                success: true,
                data: {
                    id: chat.id,
                    title: chat.title,
                    userId: chat.userId,
                    createdAt: chat.createdAt.toISOString(),
                    updatedAt: chat.updatedAt.toISOString(),
                },
            };

            return reply.code(201).send(response);
        }
    );
}
