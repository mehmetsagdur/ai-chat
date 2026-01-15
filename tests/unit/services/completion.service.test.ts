import { describe, it, expect, beforeEach, vi } from 'vitest';
import { CompletionService } from '../../../src/services/completion.service.js';
import { ToolService } from '../../../src/services/tool.service.js';
import { createMockFactory, MessageFixture } from '../../fixtures/index.js';


vi.mock('../../../src/core/database/index.js', () => {
    const mockMessage = {
        create: vi.fn(),
        findMany: vi.fn(),
    };

    // Create a mock client that passes itself (or a subset) to the transaction callback
    const mockPrisma = {
        message: mockMessage,
        $transaction: vi.fn((callback) => callback({ message: mockMessage })),
    };

    return { prisma: mockPrisma };
});

vi.mock('../../../src/core/feature-flags/index.js', () => ({
    featureFlagManager: {
        isStreamingEnabled: vi.fn(),
        isAIToolsEnabled: vi.fn(),
    },
}));

// Mock Logger
vi.mock('../../../src/core/logger/index.js', () => ({
    logger: {
        info: vi.fn(),
        debug: vi.fn(),
        error: vi.fn(),
    },
}));

// Mock Strategy Factory
const mockStrategyExecute = vi.fn();
vi.mock('../../../src/strategies/completion/strategy.factory.js', () => {
    return {
        CompletionStrategyFactory: class {
            getStrategy = vi.fn().mockReturnValue({
                execute: mockStrategyExecute,
            });
        },
    };
});

describe('CompletionService', () => {
    let completionService: CompletionService;
    let messageRepository: any;
    let toolService: ToolService;
    let prisma: any;
    let featureFlagManager: any;

    const messageFixture = createMockFactory(MessageFixture);

    beforeEach(async () => {
        vi.clearAllMocks();

        // Get mocked modules
        const dbModule = await import('../../../src/core/database/index.js');
        prisma = dbModule.prisma;

        const ffModule = await import('../../../src/core/feature-flags/index.js');
        featureFlagManager = ffModule.featureFlagManager;

        // Mock repositories
        const { MessageRepository } = await import('../../../src/repositories/index.js');
        messageRepository = new MessageRepository(prisma);

        // Mock ToolService
        toolService = new ToolService();
        vi.spyOn(toolService, 'detectTool');
        vi.spyOn(toolService, 'executeTool');

        completionService = new CompletionService(messageRepository, toolService);
    });

    it('should process completion with streaming enabled', async () => {
        // Arrange
        const request = { chatId: '123', message: 'Hello', userId: 'user1' };
        vi.mocked(featureFlagManager.isStreamingEnabled).mockReturnValue(true);
        vi.mocked(featureFlagManager.isAIToolsEnabled).mockReturnValue(false);
        vi.mocked(prisma.message.create).mockResolvedValue({ id: 'msg1' });
        vi.mocked(prisma.message.findMany).mockResolvedValue([]);

        // Act
        await completionService.processCompletion(request as any, {} as any);

        // Assert
        expect(featureFlagManager.isStreamingEnabled).toHaveBeenCalled();
        expect(prisma.$transaction).toHaveBeenCalled();
        expect(prisma.message.create).toHaveBeenCalledTimes(2); // User + Assistant
        expect(mockStrategyExecute).toHaveBeenCalled();
    });

    it('should use basic mock response when tools are disabled', async () => {
        // Arrange
        const request = { chatId: '123', message: 'Hello', userId: 'user1' };
        vi.mocked(featureFlagManager.isAIToolsEnabled).mockReturnValue(false);
        vi.mocked(prisma.message.create).mockResolvedValue({ id: 'msg1' });
        vi.mocked(prisma.message.findMany).mockResolvedValue([]);

        // Act
        await completionService.processCompletion(request as any, {} as any);

        // Assert
        expect(toolService.detectTool).not.toHaveBeenCalled();
    });

    it('should try to detect tool when tools are enabled', async () => {
        // Arrange
        const request = { chatId: '123', message: 'weather in London', userId: 'user1' };
        vi.mocked(featureFlagManager.isAIToolsEnabled).mockReturnValue(true);
        vi.mocked(prisma.message.create).mockResolvedValue({ id: 'msg1' });
        vi.mocked(prisma.message.findMany).mockResolvedValue([]);

        vi.mocked(toolService.detectTool).mockReturnValue('getCurrentWeather');
        vi.mocked(toolService.executeTool).mockReturnValue({
            toolName: 'getCurrentWeather',
            toolInput: { location: 'London' },
            result: { temperature: 20, condition: 'Sunny' }
        } as any);

        // Act
        await completionService.processCompletion(request as any, {} as any);

        // Assert
        expect(toolService.detectTool).toHaveBeenCalledWith('weather in London');
        expect(toolService.executeTool).toHaveBeenCalledWith('getCurrentWeather', 'weather in London');
    });

    it('should fallback to mock response if tool detection returns null', async () => {
        // Arrange
        const request = { chatId: '123', message: 'Just saying hi', userId: 'user1' };
        vi.mocked(featureFlagManager.isAIToolsEnabled).mockReturnValue(true);
        vi.mocked(prisma.message.create).mockResolvedValue({ id: 'msg1' });
        vi.mocked(prisma.message.findMany).mockResolvedValue([]);

        vi.mocked(toolService.detectTool).mockReturnValue(null);

        // Act
        await completionService.processCompletion(request as any, {} as any);

        // Assert
        expect(toolService.detectTool).toHaveBeenCalled();
        expect(toolService.executeTool).not.toHaveBeenCalled();
    });

    it('should handle tool execution errors gracefully', async () => {
        // Arrange
        const request = { chatId: '123', message: 'weather in London', userId: 'user1' };
        vi.mocked(featureFlagManager.isAIToolsEnabled).mockReturnValue(true);
        vi.mocked(prisma.message.create).mockResolvedValue({ id: 'msg1' });
        vi.mocked(prisma.message.findMany).mockResolvedValue([]);

        vi.mocked(toolService.detectTool).mockReturnValue('getCurrentWeather');
        vi.mocked(toolService.executeTool).mockImplementation(() => {
            throw new Error('Tool failed');
        });

        // Act
        await completionService.processCompletion(request as any, {} as any);

        // Assert
        expect(toolService.executeTool).toHaveBeenCalled();
        // Should still complete transaction even if tool fails (fallback response)
        expect(prisma.message.create).toHaveBeenCalledTimes(2);
    });
});
