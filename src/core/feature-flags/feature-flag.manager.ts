import { configService, type FeatureFlags } from '../config/index.js';

export type FeatureFlagKey = keyof FeatureFlags;

/**
 * FeatureFlagManager - Singleton Pattern
 * Provides runtime feature flag evaluation with type-safe access.
 */
class FeatureFlagManager {
    private static instance: FeatureFlagManager;

    private constructor() { }

    public static getInstance(): FeatureFlagManager {
        if (!FeatureFlagManager.instance) {
            FeatureFlagManager.instance = new FeatureFlagManager();
        }
        return FeatureFlagManager.instance;
    }

    /**
     * Check if a boolean feature flag is enabled.
     */
    public isEnabled(flag: 'STREAMING_ENABLED' | 'AI_TOOLS_ENABLED' | 'CHAT_HISTORY_ENABLED'): boolean {
        return configService.getFeatureFlag(flag);
    }

    /**
     * Get a numeric feature flag value.
     */
    public getNumericValue(flag: 'PAGINATION_LIMIT'): number {
        return configService.getFeatureFlag(flag);
    }

    /**
     * Get any feature flag value.
     */
    public getValue<K extends FeatureFlagKey>(flag: K): FeatureFlags[K] {
        return configService.getFeatureFlag(flag);
    }

    /**
     * Get all feature flags.
     */
    public getAll(): FeatureFlags {
        return configService.getAllFeatureFlags();
    }

    /**
     * Reload feature flags from environment.
     */
    public async reload(): Promise<void> {
        await configService.reload();
    }

    /**
     * Check streaming mode.
     */
    public isStreamingEnabled(): boolean {
        return this.isEnabled('STREAMING_ENABLED');
    }

    /**
     * Get pagination limit.
     */
    public getPaginationLimit(): number {
        return this.getNumericValue('PAGINATION_LIMIT');
    }

    /**
     * Check if AI tools are enabled.
     */
    public isAIToolsEnabled(): boolean {
        return this.isEnabled('AI_TOOLS_ENABLED');
    }

    /**
     * Check if full chat history is enabled.
     */
    public isChatHistoryEnabled(): boolean {
        return this.isEnabled('CHAT_HISTORY_ENABLED');
    }

    /**
     * Get rate limit per minute.
     */
    public getRateLimitPerMinute(): number {
        return configService.getFeatureFlag('RATE_LIMIT_PER_MINUTE');
    }
}

export const featureFlagManager = FeatureFlagManager.getInstance();
