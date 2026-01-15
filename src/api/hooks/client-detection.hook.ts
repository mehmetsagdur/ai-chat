import type { FastifyRequest, FastifyReply } from 'fastify';
import { logger } from '../../core/logger/index.js';
import { ClientType, type ClientTypeValue } from '../../types/index.js';

declare module 'fastify' {
    interface FastifyRequest {
        clientType?: ClientTypeValue;
    }
}

/**
 * Client Type Detection Hook
 * Detects the client type from headers (Web/Mobile/Desktop).
 */
export async function clientDetectionHook(
    request: FastifyRequest,
    _reply: FastifyReply
): Promise<void> {
    const clientTypeHeader = request.headers['x-client-type'] as string | undefined;
    const userAgent = request.headers['user-agent'] || '';

    let clientType: ClientTypeValue = ClientType.UNKNOWN;

    // First check explicit header
    if (clientTypeHeader) {
        const normalized = clientTypeHeader.toLowerCase();
        if ([ClientType.WEB, ClientType.MOBILE, ClientType.DESKTOP].includes(normalized as ClientType)) {
            clientType = normalized as ClientTypeValue;
        }
    } else {
        // Fallback to user agent detection
        clientType = detectFromUserAgent(userAgent);
    }

    request.clientType = clientType;

    logger.debug('Client type detected', {
        clientType,
        userAgent: userAgent.substring(0, 100),
    });
}

function detectFromUserAgent(userAgent: string): ClientTypeValue {
    const ua = userAgent.toLowerCase();

    // Mobile detection
    if (
        ua.includes('mobile') ||
        ua.includes('android') ||
        ua.includes('iphone') ||
        ua.includes('ipad')
    ) {
        return ClientType.MOBILE;
    }

    // Desktop detection (Electron, etc.)
    if (ua.includes('electron')) {
        return ClientType.DESKTOP;
    }

    // Default to web for browsers
    if (
        ua.includes('mozilla') ||
        ua.includes('chrome') ||
        ua.includes('safari') ||
        ua.includes('firefox')
    ) {
        return ClientType.WEB;
    }

    return ClientType.UNKNOWN;
}
