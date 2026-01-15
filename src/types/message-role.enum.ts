/**
 * Message role enum for type safety.
 * Used across the codebase for message role validation.
 */
export enum MessageRole {
    USER = 'user',
    ASSISTANT = 'assistant',
}

/**
 * Type for message role string literals.
 */
export type MessageRoleType = `${MessageRole}`;
