import { ErrorCodes } from '../dto/error.dto.js';

/**
 * Base application error class.
 * All custom errors should extend this class.
 */
export class AppError extends Error {
    public readonly statusCode: number;
    public readonly code: string;
    public readonly isOperational: boolean;
    public readonly details?: unknown;

    constructor(
        message: string,
        statusCode: number = 500,
        code: string = ErrorCodes.INTERNAL_ERROR,
        details?: unknown
    ) {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
        this.isOperational = true;
        this.details = details;

        // Maintains proper stack trace for where error was thrown
        Error.captureStackTrace(this, this.constructor);

        // Set prototype explicitly for instanceof to work correctly
        Object.setPrototypeOf(this, new.target.prototype);
    }

    /**
     * Convert error to API response format.
     */
    toJSON() {
        const errorResponse: {
            code: string;
            message: string;
            details?: unknown;
        } = {
            code: this.code,
            message: this.message,
        };

        if (this.details !== undefined) {
            errorResponse.details = this.details;
        }

        return {
            success: false as const,
            error: errorResponse,
        };
    }
}

/**
 * 400 Bad Request - Validation errors
 */
export class ValidationError extends AppError {
    constructor(message: string = 'Validation failed', details?: unknown) {
        super(message, 400, ErrorCodes.VALIDATION_ERROR, details);
    }
}

/**
 * 401 Unauthorized - Authentication required
 */
export class UnauthorizedError extends AppError {
    constructor(message: string = 'Authentication required') {
        super(message, 401, ErrorCodes.UNAUTHORIZED);
    }
}

/**
 * 403 Forbidden - Access denied
 */
export class ForbiddenError extends AppError {
    constructor(message: string = 'Access denied') {
        super(message, 403, 'FORBIDDEN');
    }
}

/**
 * 404 Not Found - Resource not found
 */
export class NotFoundError extends AppError {
    constructor(message: string = 'Resource not found') {
        super(message, 404, ErrorCodes.NOT_FOUND);
    }
}

/**
 * 404 Chat Not Found - Specific chat not found
 */
export class ChatNotFoundError extends AppError {
    constructor(message: string = 'Chat not found or access denied') {
        super(message, 404, ErrorCodes.CHAT_NOT_FOUND);
    }
}

/**
 * 429 Too Many Requests - Rate limit exceeded
 */
export class RateLimitError extends AppError {
    public readonly retryAfter: number;

    constructor(retryAfter: number, message: string = 'Too many requests. Please try again later.') {
        super(message, 429, 'RATE_LIMIT_EXCEEDED', { retryAfter });
        this.retryAfter = retryAfter;
    }
}

/**
 * 500 Internal Server Error
 */
export class InternalError extends AppError {
    constructor(message: string = 'Internal server error') {
        super(message, 500, ErrorCodes.INTERNAL_ERROR);
    }
}
