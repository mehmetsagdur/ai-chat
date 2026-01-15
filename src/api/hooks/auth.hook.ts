import type { FastifyRequest, FastifyReply } from 'fastify';
import { logger } from '../../core/logger/index.js';

export interface JwtPayload {
    userId: string;
    email: string;
    iat?: number;
    exp?: number;
}

declare module 'fastify' {
    interface FastifyRequest {
        user?: JwtPayload;
    }
}

/**
 * JWT Authentication Hook
 * Validates JWT token and extracts user information.
 */
export async function authHook(
    request: FastifyRequest,
    reply: FastifyReply
): Promise<void> {
    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        logger.warn('Missing or invalid authorization header', {
            path: request.url,
            method: request.method,
        });
        reply.code(401).send({
            success: false,
            error: {
                code: 'UNAUTHORIZED',
                message: 'Missing or invalid authorization header',
            },
        });
        return;
    }

    const token = authHeader.substring(7);

    try {
        // Mock JWT verification - in production use proper JWT verification
        // For this case study, we accept any token and extract a mock user
        const payload = mockVerifyToken(token);

        request.user = payload;

        logger.debug('User authenticated', {
            userId: payload.userId,
            email: payload.email,
        });
    } catch (error) {
        logger.error('JWT verification failed', { error });
        reply.code(401).send({
            success: false,
            error: {
                code: 'INVALID_TOKEN',
                message: 'Invalid or expired token',
            },
        });
    }
}

/**
 * Mock token verification for development.
 * In production, use proper JWT verification with secret.
 */
function mockVerifyToken(token: string): JwtPayload {
    // SECURITY: In production, reject mock tokens and require real JWT validation
    if (process.env.NODE_ENV === 'production') {
        // In production, you would implement real JWT verification here
        // For now, we throw an error to ensure mock tokens are rejected
        throw new Error('Mock JWT verification not allowed in production');
    }

    // For testing, we accept tokens in format: "user-{userId}" or any token
    // and create a mock user
    if (token.startsWith('user-')) {
        const userId = token.substring(5);
        return {
            userId,
            email: `${userId}@example.com`,
            iat: Date.now(),
            exp: Date.now() + 3600000,
        };
    }

    // Default mock user for any other token (development only)
    return {
        userId: 'default-user-id',
        email: 'user@example.com',
        iat: Date.now(),
        exp: Date.now() + 3600000,
    };
}
