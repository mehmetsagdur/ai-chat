import type { FastifyReply } from 'fastify';
import type { CompletionResult } from './types.js';

/**
 * Completion Strategy Interface
 * Defines the contract for different completion response strategies.
 */
export interface ICompletionStrategy {
    execute(result: CompletionResult, reply: FastifyReply): Promise<void>;
}
