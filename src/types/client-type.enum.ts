/**
 * Client type enum for detecting request origin.
 * Used by client detection middleware.
 */
export enum ClientType {
    WEB = 'web',
    MOBILE = 'mobile',
    DESKTOP = 'desktop',
    UNKNOWN = 'unknown',
}

/**
 * Type for client type string literals.
 */
export type ClientTypeValue = `${ClientType}`;
