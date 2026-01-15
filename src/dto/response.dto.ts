export interface ApiResponse<T> {
    success: true;
    data: T;
    meta?: {
        pagination?: PaginationMeta;
        [key: string]: unknown;
    };
}

export interface PaginationMeta {
    total: number;
    nextCursor: string | null;
    hasMore: boolean;
}

export interface ChatDto {
    id: string;
    title: string;
    userId: string;
    createdAt: string;
    updatedAt: string;
}

export interface MessageDto {
    id: string;
    chatId: string;
    role: 'user' | 'assistant';
    content: string;
    createdAt: string;
}

export interface ChatListDto {
    chats: ChatDto[];
}

export interface MessageHistoryDto {
    messages: MessageDto[];
    total: number;
    isLimited: boolean;
}

export interface CompletionResponseDto {
    content: string;
    model: string;
    usage: {
        promptTokens: number;
        completionTokens: number;
        totalTokens: number;
    };
    toolExecutions?: Array<{
        tool: string;
        input: Record<string, unknown>;
        result: Record<string, unknown>;
    }>;
}
