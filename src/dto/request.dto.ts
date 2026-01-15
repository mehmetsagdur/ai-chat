/**
 * Request DTOs - Centralized request type definitions.
 * These types are shared across routes and validation schemas.
 */

/**
 * Query parameters for GET /api/v1/chats
 */
export interface ChatsQueryDto {
    cursor?: string;
}

/**
 * Path parameters for chat-specific endpoints
 */
export interface ChatParamsDto {
    chatId: string;
}

/**
 * Request body for POST /api/v1/chats/:chatId/completion
 */
export interface CompletionBodyDto {
    message: string;
}

/**
 * Request body for POST /api/v1/chats
 */
export interface CreateChatBodyDto {
    title: string;
}
