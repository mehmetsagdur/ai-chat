export interface ErrorDto {
    success: false;
    error: {
        code: string;
        message: string;
        details?: unknown;
    };
}

export const ErrorCodes = {
    // Authentication errors
    UNAUTHORIZED: 'UNAUTHORIZED',
    INVALID_TOKEN: 'INVALID_TOKEN',
    APP_CHECK_FAILED: 'APP_CHECK_FAILED',

    // Resource errors
    NOT_FOUND: 'NOT_FOUND',
    CHAT_NOT_FOUND: 'CHAT_NOT_FOUND',

    // Validation errors
    VALIDATION_ERROR: 'VALIDATION_ERROR',
    INVALID_REQUEST: 'INVALID_REQUEST',

    // Server errors
    INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];
