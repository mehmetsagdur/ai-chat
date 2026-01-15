import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CompletionService } from '../../src/services/completion.service';
import { MessageRepository } from '../../src/repositories';
import { ToolService } from '../../src/services/tool.service';
import { featureFlagManager } from '../../src/core/feature-flags';
import { MockAIProvider } from '../../src/core/ai/mock-ai.provider';

// Mock dependencies
vi.mock('../../src/repositories');
vi.mock('../../src/services/tool.service');
vi.mock('../../src/core/ai/mock-ai.provider');


// Specific mock for feature flags to allow spyOn
vi.mock('../../src/core/feature-flags', () => ({
    featureFlagManager: {
        isStreamingEnabled: vi.fn(),
        isAIToolsEnabled: vi.fn(),
        isChatHistoryEnabled: vi.fn(),
        getPaginationLimit: vi.fn(),
    }
}));

// Mock database prisma client
vi.mock('../../src/core/database', () => {
    const mockPrisma = {
        message: {
            create: vi.fn().mockResolvedValue({}),
            findMany: vi.fn().mockResolvedValue([]),
        },
    } as any;
    mockPrisma.$transaction = vi.fn((callback: any) => callback(mockPrisma));
    return { prisma: mockPrisma };
});

describe('CompletionService', () => {
    let completionService: CompletionService;
    let mockMessageRepository: any;
    let mockToolService: any;

    const mockReply = {
        sse: vi.fn(),
        send: vi.fn(),
        header: vi.fn(),
        code: vi.fn().mockReturnThis(),
        raw: {
            writeHead: vi.fn(),
            write: vi.fn(),
            end: vi.fn(),
        }
    };

    beforeEach(() => {
        vi.clearAllMocks();

        mockMessageRepository = new MessageRepository({} as any);
        mockToolService = new ToolService();

        // Mock AI Provider response via prototype
        MockAIProvider.prototype.generateResponse = vi.fn().mockResolvedValue({
            role: 'assistant',
            content: 'AI Response',
            model: 'test-model',
            usage: {
                prompt_tokens: 10,
                completion_tokens: 20,
                total_tokens: 30
            },
            toolExecutions: []
        });

        completionService = new CompletionService(mockMessageRepository, mockToolService);
    });

    it('should use SSE strategy when STREAMING_ENABLED is true', async () => {
        // Arrange
        vi.mocked(featureFlagManager.isStreamingEnabled).mockReturnValue(true);
        vi.mocked(featureFlagManager.isAIToolsEnabled).mockReturnValue(false);

        const request = {
            chatId: 'chat-1',
            message: 'Hello',
            userId: 'user-1'
        };

        // Act
        await completionService.processCompletion(request, mockReply as any);

        // Assert
        expect(featureFlagManager.isStreamingEnabled).toHaveBeenCalled();
        expect(mockReply.raw.writeHead).toHaveBeenCalledWith(200, expect.objectContaining({
            'Content-Type': 'text/plain; charset=utf-8'
        }));
    });

    it('should use JSON strategy when STREAMING_ENABLED is false', async () => {
        // Arrange
        vi.mocked(featureFlagManager.isStreamingEnabled).mockReturnValue(false);
        vi.mocked(featureFlagManager.isAIToolsEnabled).mockReturnValue(false);

        const request = {
            chatId: 'chat-1',
            message: 'Hello',
            userId: 'user-1'
        };

        // Act
        await completionService.processCompletion(request, mockReply as any);

        // Assert
        expect(featureFlagManager.isStreamingEnabled).toHaveBeenCalled();
        expect(mockReply.send).toHaveBeenCalled();
    });

    it('should detect tools when AI_TOOLS_ENABLED is true', async () => {
        // Arrange
        vi.mocked(featureFlagManager.isStreamingEnabled).mockReturnValue(false);
        vi.mocked(featureFlagManager.isAIToolsEnabled).mockReturnValue(true);
        vi.spyOn(mockToolService, 'detectTool').mockReturnValue('weather');

        const request = {
            chatId: 'chat-1',
            message: 'What is the weather?',
            userId: 'user-1'
        };

        // Act
        await completionService.processCompletion(request, mockReply as any);

        // Assert
        expect(featureFlagManager.isAIToolsEnabled).toHaveBeenCalled();
        expect(mockToolService.detectTool).toHaveBeenCalledWith(request.message);
    });
});
