import type { FastifyRequest, FastifyReply } from 'fastify';
import { logger } from '../../core/logger/index.js';

/**
 * Request Validation Hook
 * Centralized request validation logging and custom validation logic.
 * Works alongside Fastify's built-in schema validation.
 */
export async function validationHook(
    request: FastifyRequest,
    _reply: FastifyReply
): Promise<void> {
    const contentType = request.headers['content-type'];
    const method = request.method;

    // Log validation context
    logger.debug('Request validation', {
        method,
        url: request.url,
        contentType,
        hasBody: !!request.body,
        queryParams: Object.keys(request.query as object).length,
    });

    // Custom validation for POST/PUT/PATCH requests
    if (['POST', 'PUT', 'PATCH'].includes(method)) {
        // Ensure JSON content type for requests with body
        if (request.body && contentType && !contentType.includes('application/json')) {
            logger.warn('Invalid content type for request with body', {
                method,
                url: request.url,
                contentType,
            });
        }
    }

    // Additional custom validations can be added here
    // For example, checking for required headers, validating request size, etc.
}
