export interface ToolExecution {
    toolName: string;
    toolInput: Record<string, unknown>;
    result: Record<string, unknown>;
}

export interface CompletionRequest {
    chatId: string;
    message: string;
    userId: string;
}

export interface CompletionResult {
    content: string;
    toolExecutions: ToolExecution[];
    model: string;
    usage: {
        promptTokens: number;
        completionTokens: number;
        totalTokens: number;
    };
}

export interface SSEEvent {
    event: 'thinking' | 'tool_execution' | 'content' | 'done' | 'error';
    data: unknown;
}
