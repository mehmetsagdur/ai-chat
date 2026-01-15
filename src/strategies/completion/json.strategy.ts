import type { FastifyReply } from 'fastify';
import type { ICompletionStrategy } from './completion.strategy.js';
import type { CompletionResult } from './types.js';
import { logger } from '../../core/logger/index.js';

/**
 * JSON Strategy - Regular JSON response implementation.
 * Used when STREAMING_ENABLED = false.
 */
export class JsonStrategy implements ICompletionStrategy {
    async execute(result: CompletionResult, reply: FastifyReply): Promise<void> {
        logger.debug('Executing JSON strategy');

        const response = {
            success: true,
            data: {
                content: result.content,
                model: result.model,
                usage: result.usage,
                ...(result.toolExecutions.length > 0 && {
                    toolExecutions: result.toolExecutions.map((tool) => ({
                        tool: tool.toolName,
                        input: tool.toolInput,
                        result: tool.result,
                    })),
                }),
            },
        };

        reply.code(200).send(response);
    }
}
