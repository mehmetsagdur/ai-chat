import { IAIProvider, AIResponse } from './ai-provider.interface.js';
import { ToolExecution } from '../../strategies/completion/types.js';

export class MockAIProvider implements IAIProvider {
    async generateResponse(
        message: string,
        historyMessages: { role: string; content: string }[],
        toolsEnabled: boolean,
        detectedTool?: string | null,
        toolResult?: ToolExecution
    ): Promise<AIResponse> {
        // Simulate processing time
        await new Promise((resolve) => setTimeout(resolve, 100));

        let content: string;
        let toolExecutions: ToolExecution[] = [];

        if (toolResult) {
            toolExecutions.push(toolResult);
            if (detectedTool === 'getCurrentWeather') {
                content = `Based on the weather data, it's currently ${toolResult.result.temperature}°C and ${toolResult.result.condition} in ${toolResult.result.location}.`;
            } else {
                content = `Tool ${detectedTool} executed successfully.`;
            }
        } else {
            content = this.generateMockResponse(message, historyMessages.length);
        }

        return {
            content,
            toolExecutions,
            model: 'mock-gpt-4',
            usage: {
                promptTokens: message.length,
                completionTokens: content.length,
                totalTokens: message.length + content.length,
            },
        };
    }

    private generateMockResponse(message: string, historyLength: number): string {
        const responses = [
            `I understand you're asking about "${message.substring(0, 50)}...". Let me help you with that.`,
            `That's an interesting question! Based on our conversation (${historyLength + 1} messages so far), I'd say...`,
            `Great point! Here's my perspective on "${message.substring(0, 30)}..."`,
            `I've analyzed your request and here's what I found relevant to your query.`,
        ];
        return responses[Math.floor(Math.random() * responses.length)];
    }
}
