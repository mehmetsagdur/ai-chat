import type { FastifyReply } from 'fastify';
import type { ICompletionStrategy } from './completion.strategy.js';
import type { CompletionResult } from './types.js';
import { logger } from '../../core/logger/index.js';

/**
 * SSE Strategy - Server-Sent Events streaming implementation.
 * Adapted for Vercel AI SDK (Data Stream Protocol).
 * 
 * Protocol:
 * 0: Text parts
 * 9: Data/Tool parts (custom convention or 'd' in newer SDKs, but '0' is standard text)
 * e: Error parts
 */
export class SSEStrategy implements ICompletionStrategy {
    async execute(result: CompletionResult, reply: FastifyReply): Promise<void> {
        logger.debug('Executing SSE strategy (Vercel AI SDK compatible)');

        try {
            // Use `raw.writeHead` to bypass Fastify buffering. Required for Vercel AI streaming compatibility.
            reply.raw.writeHead(200, {
                'Content-Type': 'text/plain; charset=utf-8',
                'X-Vercel-AI-Data-Stream': 'v1',
                'Cache-Control': 'no-cache',
                'Connection': 'keep-alive',
                'Access-Control-Allow-Origin': '*',
            });

            // Send tool execution info as data (Protocol '2' is for data in some versions, or just manual JSON)
            // We'll mimic the standard text stream for now mainly.

            // Send thinking...
            // Note: In Data Stream Protocol, '0' is for text.

            // Send tool outputs if any (as text annotations for now or proper data if using experimental)
            for (const tool of result.toolExecutions) {
                const toolData = JSON.stringify({
                    type: 'tool_execution',
                    ...tool
                });
                // Using '8' for data message (standard in v3.3+) or just side-channel
                // We will just send it as a text prefix for visibility in this mock
                // or use the '2' (data) protocol part.
                reply.raw.write(`8:[${toolData}]\n`);
                await this.delay(50);
            }

            // Stream content word by word
            const words = result.content.split(' ');
            for (let i = 0; i < words.length; i++) {
                const chunk = words[i] + (i < words.length - 1 ? ' ' : '');
                // Protocol '0' is for text parts
                // Format: 0:"quoted_text"\n
                reply.raw.write(`0:${JSON.stringify(chunk)}\n`);
                await this.delay(30);
            }

            // Finish with usage data if needed (Protocol 'e' for finish or just end)
            // reply.raw.write(`e:${JSON.stringify({ finishReason: 'stop', usage: result.usage })}\n`);

            reply.raw.end();
        } catch (error) {
            logger.error('Streaming error', { error });
            // Protocol '3' is for error
            // reply.raw.write(`3:${JSON.stringify(error)}\n`);
            if (!reply.raw.writableEnded) {
                reply.raw.end();
            }
        }
    }

    private delay(ms: number): Promise<void> {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }
}

