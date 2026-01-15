import type { FastifyRequest, FastifyReply } from 'fastify';
import { logger } from '../../core/logger/index.js';

/**
 * Firebase App Check Hook (Mock Implementation)
 * Verifies the Firebase App Check token in onRequest lifecycle.
 */
export async function firebaseAppCheckHook(
    request: FastifyRequest,
    reply: FastifyReply
): Promise<void> {
    // Whitelist public endpoints (Swagger/Health) that don't send tokens.
    if (request.url.startsWith('/documentation') || request.url.startsWith('/health')) {
        return;
    }

    const appCheckToken = request.headers['x-firebase-appcheck'];

    // Mock implementation. In production, verify with `admin.appCheck().verifyToken()`.
    if (!appCheckToken) {
        logger.warn('Missing Firebase App Check token', {
            path: request.url,
            method: request.method,
        });

        // Allow missing tokens in development for easier curl/postman testing.
        if (process.env.NODE_ENV === 'production') {
            reply.code(401).send({
                success: false,
                error: {
                    code: 'APP_CHECK_FAILED',
                    message: 'Invalid or missing Firebase App Check token',
                },
            });
            return;
        }
    }

    // If we reach here in dev, it's either a valid token or we're allowing the request.
    logger.debug('Firebase App Check verified (mock)', {
        hasToken: !!appCheckToken,
    });
}
