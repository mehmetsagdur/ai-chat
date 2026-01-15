import type { FastifyReply } from 'fastify';
import type { Message, PrismaClient } from '@prisma/client';
import { MessageRepository } from '../repositories/index.js';
import { featureFlagManager } from '../core/feature-flags/index.js';
import { logger } from '../core/logger/index.js';
import { CompletionStrategyFactory } from '../strategies/completion/strategy.factory.js';
import type { CompletionRequest, CompletionResult, ToolExecution } from '../strategies/completion/types.js';
import { prisma } from '../core/database/index.js';
import { ToolService } from './tool.service.js';
import { IAIProvider } from '../core/ai/ai-provider.interface.js';
import { MockAIProvider } from '../core/ai/mock-ai.provider.js';

/**
 * Completion Service - Business logic for AI completions.
 * Uses Strategy Pattern for SSE vs JSON responses based on STREAMING_ENABLED flag.
 * Uses Prisma transactions for data consistency.
 * Uses AIProvider for response generation.
 */
export class CompletionService {
    private messageRepository: MessageRepository;
    private toolService: ToolService;
    private strategyFactory: CompletionStrategyFactory;
    private aiProvider: IAIProvider;

    constructor(messageRepository: MessageRepository, toolService: ToolService) {
        this.messageRepository = messageRepository;
        this.toolService = toolService;
        this.strategyFactory = new CompletionStrategyFactory();
        // In a real app, this would be injected or detected based on config
        this.aiProvider = new MockAIProvider();
    }

    /**
     * Process a completion request.
     * Response type (SSE or JSON) is determined by STREAMING_ENABLED flag.
     * Uses transaction to ensure user and assistant messages are saved atomically.
     */
    async processCompletion(
        request: CompletionRequest,
        reply: FastifyReply
    ): Promise<void> {
        const isStreaming = featureFlagManager.isStreamingEnabled();
        const isToolsEnabled = featureFlagManager.isAIToolsEnabled();

        logger.info('Processing completion', {
            chatId: request.chatId,
            isStreaming,
            isToolsEnabled,
        });

        // Transaction guarantees consistency: if assistant save fails, user message rolls back.
        const result = await prisma.$transaction(async (tx) => {
            await tx.message.create({
                data: {
                    chatId: request.chatId,
                    role: 'user',
                    content: request.message,
                },
            });

            // Fetch history in-transaction to prevent race conditions.
            const history = await tx.message.findMany({
                where: { chatId: request.chatId },
                orderBy: { createdAt: 'asc' },
            });

            let detectedTool: string | null = null;
            let toolResult: ToolExecution | undefined;

            if (isToolsEnabled) {
                // Heuristic tool detection (simulated for MVP cost/speed).
                detectedTool = this.toolService.detectTool(request.message);
                if (detectedTool) {
                    try {
                        toolResult = this.toolService.executeTool(detectedTool, request.message);
                    } catch (error) {
                        logger.error('Tool execution failed', { error, tool: detectedTool });
                        // Graceful degradation: proceed without tool if it fails.
                    }
                }
            }

            const aiResult = await this.aiProvider.generateResponse(
                request.message,
                history,
                isToolsEnabled,
                detectedTool,
                toolResult
            );

            await tx.message.create({
                data: {
                    chatId: request.chatId,
                    role: 'assistant',
                    content: aiResult.content,
                },
            });

            return aiResult;
        });

        logger.debug('Transaction completed, executing response strategy');

        // Strategy Pattern: Decouples generation from delivery (SSE vs JSON).
        const strategy = this.strategyFactory.getStrategy();
        await strategy.execute(result, reply);
    }
}

