import type { FastifyRequest, FastifyReply } from 'fastify';
import { logger } from '../../core/logger/index.js';

/**
 * Logging Hook
 * Structured logging for every request with timing.
 */
export async function loggingHook(
    request: FastifyRequest,
    _reply: FastifyReply
): Promise<void> {
    const startTime = Date.now();

    // Store start time for response logging
    request.startTime = startTime;

    logger.info('Incoming request', {
        method: request.method,
        url: request.url,
        params: request.params as Record<string, unknown>,
        query: request.query as Record<string, unknown>,
        clientType: request.clientType,
        userId: request.user?.userId,
        requestId: request.id,
    });

    // Log on response finish using native Node.js event
    request.raw.on('close', () => {
        const duration = Date.now() - startTime;
        logger.info('Request completed', {
            method: request.method,
            url: request.url,
            duration: `${duration}ms`,
            requestId: request.id,
        });
    });
}

declare module 'fastify' {
    interface FastifyRequest {
        startTime?: number;
    }
}
