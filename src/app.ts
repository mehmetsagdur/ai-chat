import Fastify, { type FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import { configService } from './core/config/index.js';
import { database, prisma } from './core/database/index.js';
import { logger } from './core/logger/index.js';
import { featureFlagManager } from './core/feature-flags/index.js';
import { firebaseAppCheckHook, errorHandler, notFoundHandler, startRateLimitCleanup } from './api/hooks/index.js';
import { chatRoutes } from './api/routes/index.js';
import { ChatRepository, MessageRepository, UserRepository } from './repositories/index.js';
import { ChatService, MessageService, CompletionService, ToolService } from './services/index.js';

// Use Fastify's native DI to keep services as testable singletons without 3rd party bloat.
declare module 'fastify' {
    interface FastifyInstance {
        chatService: ChatService;
        messageService: MessageService;
        completionService: CompletionService;
        toolService: ToolService;
        userRepository: UserRepository;
    }
}

/**
 * Build and configure Fastify application.
 */
export async function buildApp(): Promise<FastifyInstance> {
    const app = Fastify({
        logger: false, // Disable default logger; we use custom Pino instance.
        requestIdHeader: 'x-request-id',
        requestIdLogLabel: 'requestId',
    });

    await app.register(cors, {
        origin: true,
        credentials: true,
    });

    app.setErrorHandler(errorHandler);
    app.setNotFoundHandler(notFoundHandler);

    // Swagger for API docs
    await app.register(import('@fastify/swagger'), {
        swagger: {
            info: {
                title: 'AI Chat Backend API',
                description: 'AI Chat System Backend Documentation',
                version: '1.0.0',
            },
            host: 'localhost:3000',
            schemes: ['http'],
            consumes: ['application/json'],
            produces: ['application/json'],
            tags: [
                { name: 'Chats', description: 'Chat related endpoints' },
            ],
            securityDefinitions: {
                apiKey: {
                    type: 'apiKey',
                    name: 'Authorization',
                    in: 'header',
                },
            },
        },
    });

    await app.register(import('@fastify/swagger-ui'), {
        routePrefix: '/documentation',
        uiConfig: {
            docExpansion: 'full',
            deepLinking: false,
        },
    });

    // SECURITY: Must run first to validate tokens before parsing/logic.
    app.addHook('onRequest', firebaseAppCheckHook);

    const userRepository = new UserRepository(prisma);
    const chatRepository = new ChatRepository(prisma);
    const messageRepository = new MessageRepository(prisma);

    // Manual injection avoids "magic" auto-wiring issues.
    const toolService = new ToolService();
    const chatService = new ChatService(chatRepository);
    const messageService = new MessageService(messageRepository);
    const completionService = new CompletionService(messageRepository, toolService);

    app.decorate('userRepository', userRepository);
    app.decorate('chatService', chatService);
    app.decorate('messageService', messageService);
    app.decorate('completionService', completionService);
    app.decorate('toolService', toolService);

    await app.register(chatRoutes, { prefix: '/api/v1/chats' });

    startRateLimitCleanup();

    app.addHook('onClose', async (instance) => {
        await database.disconnect();
    });


    // Health check endpoint
    app.get('/health', async (_request, reply) => {
        const flags = featureFlagManager.getAll();
        return reply.send({
            success: true,
            data: {
                status: 'healthy',
                timestamp: new Date().toISOString(),
                database: database.isReady() ? 'connected' : 'disconnected',
                featureFlags: flags,
            },
        });
    });

    // Feature flag reload endpoint (for runtime changes)
    app.post('/api/v1/admin/reload-flags', async (_request, reply) => {
        await featureFlagManager.reload();
        logger.info('Feature flags reloaded');
        return reply.send({
            success: true,
            data: {
                message: 'Feature flags reloaded',
                flags: featureFlagManager.getAll(),
            },
        });
    });

    return app;
}
