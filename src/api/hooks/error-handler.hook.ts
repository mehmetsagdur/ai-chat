import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { logger } from '../../core/logger/index.js';
import { AppError } from '../../errors/index.js';

export interface ErrorResponse {
    success: false;
    error: {
        code: string;
        message: string;
        details?: unknown;
    };
}

/**
 * Global Error Handler
 * Consistent error response format across all endpoints.
 * Supports custom AppError instances for proper status codes and error codes.
 */
export function errorHandler(
    error: FastifyError | AppError,
    request: FastifyRequest,
    reply: FastifyReply
): void {
    // Check if it's our custom AppError
    const isAppError = error instanceof AppError;

    const statusCode = isAppError
        ? error.statusCode
        : (error as FastifyError).statusCode || 500;

    const errorCode = isAppError
        ? error.code
        : (error as FastifyError).code || 'INTERNAL_ERROR';

    logger.error('Request error', {
        error: error.message,
        code: errorCode,
        statusCode,
        stack: error.stack,
        method: request.method,
        url: request.url,
        requestId: request.id,
    });

    // Use toJSON for AppError instances
    if (isAppError) {
        reply.code(statusCode).send(error.toJSON());
        return;
    }

    const response: ErrorResponse = {
        success: false,
        error: {
            code: errorCode,
            message: statusCode === 500 ? 'Internal server error' : error.message,
        },
    };

    // Include validation errors in development
    if (process.env.NODE_ENV === 'development' && (error as FastifyError).validation) {
        response.error.details = (error as FastifyError).validation;
    }

    reply.code(statusCode).send(response);
}

/**
 * Not Found Handler
 */
export function notFoundHandler(
    request: FastifyRequest,
    reply: FastifyReply
): void {
    logger.warn('Route not found', {
        method: request.method,
        url: request.url,
    });

    reply.code(404).send({
        success: false,
        error: {
            code: 'NOT_FOUND',
            message: `Route ${request.method} ${request.url} not found`,
        },
    });
}
