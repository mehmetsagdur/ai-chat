import { ToolExecution } from '../../strategies/completion/types.js';

export interface AIResponse {
    content: string;
    toolExecutions: ToolExecution[];
    model: string;
    usage: {
        promptTokens: number;
        completionTokens: number;
        totalTokens: number;
    };
}

export interface IAIProvider {
    generateResponse(
        message: string,
        historyMessages: { role: string; content: string }[],
        toolsEnabled: boolean,
        detectedTool?: string | null,
        toolResult?: ToolExecution
    ): Promise<AIResponse>;
}
