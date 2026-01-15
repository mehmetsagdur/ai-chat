import 'dotenv/config';

export interface FeatureFlags {
    STREAMING_ENABLED: boolean;
    PAGINATION_LIMIT: number;
    AI_TOOLS_ENABLED: boolean;
    CHAT_HISTORY_ENABLED: boolean;
    RATE_LIMIT_PER_MINUTE: number;
}

export interface AppConfig {
    nodeEnv: string;
    port: number;
    databaseUrl: string;
    jwtSecret: string;
    firebaseProjectId: string;
    featureFlags: FeatureFlags;
}

/** Minimum JWT secret length required in production */
const MIN_JWT_SECRET_LENGTH = 32;

/**
 * ConfigService - Singleton Pattern
 * Manages application configuration with hot-reload capability for feature flags.
 */
class ConfigService {
    private static instance: ConfigService;
    private config: AppConfig;
    private lastLoadTime: number = 0;

    private constructor() {
        this.config = this.loadConfig();
        this.validateProductionConfig();
    }

    public static getInstance(): ConfigService {
        if (!ConfigService.instance) {
            ConfigService.instance = new ConfigService();
        }
        return ConfigService.instance;
    }

    /**
     * Validate configuration for production environment.
     * Throws error if critical security requirements are not met.
     */
    private validateProductionConfig(): void {
        if (this.config.nodeEnv === 'production') {
            // Enforce 32+ char secret for brute-force protection.
            if (this.config.jwtSecret.length < MIN_JWT_SECRET_LENGTH) {
                throw new Error(
                    `JWT_SECRET must be at least ${MIN_JWT_SECRET_LENGTH} characters in production`
                );
            }

            // Fail fast if DB connection missing.
            if (!this.config.databaseUrl) {
                throw new Error('DATABASE_URL must be set in production');
            }
        }
    }

    private loadConfig(): AppConfig {
        this.lastLoadTime = Date.now();

        return {
            nodeEnv: process.env.NODE_ENV || 'development',
            port: parseInt(process.env.PORT || '3000', 10),
            databaseUrl: process.env.DATABASE_URL || '',
            jwtSecret: process.env.JWT_SECRET || '',
            firebaseProjectId: process.env.FIREBASE_PROJECT_ID || '',
            featureFlags: this.loadFeatureFlags(),
        };
    }

    private loadFeatureFlags(): FeatureFlags {
        const paginationLimit = parseInt(process.env.PAGINATION_LIMIT || '20', 10);
        const rateLimitPerMinute = parseInt(process.env.RATE_LIMIT_PER_MINUTE || '60', 10);

        return {
            STREAMING_ENABLED: process.env.STREAMING_ENABLED === 'true',
            PAGINATION_LIMIT: Math.min(Math.max(paginationLimit, 10), 100), // Range: 10-100
            AI_TOOLS_ENABLED: process.env.AI_TOOLS_ENABLED === 'true',
            CHAT_HISTORY_ENABLED: process.env.CHAT_HISTORY_ENABLED === 'true',
            RATE_LIMIT_PER_MINUTE: Math.min(Math.max(rateLimitPerMinute, 10), 1000), // Range: 10-1000
        };
    }

    /**
     * Reload configuration from environment without restart.
     * Useful for hot-reloading feature flags.
     * Uses dynamic ESM import for dotenv.
     */
    public async reload(): Promise<void> {
        try {
            // ESM-compatible dynamic import
            const dotenv = await import('dotenv');
            const result = dotenv.config({ override: true });
            if (result.error) {
                console.warn('Failed to reload .env file:', result.error.message);
            }
        } catch (error) {
            console.warn('Failed to import dotenv for reload:', error);
        }
        this.config = this.loadConfig();
    }

    public get<K extends keyof AppConfig>(key: K): AppConfig[K] {
        return this.config[key];
    }

    public getFeatureFlag<K extends keyof FeatureFlags>(key: K): FeatureFlags[K] {
        return this.config.featureFlags[key];
    }

    public getAllFeatureFlags(): FeatureFlags {
        return { ...this.config.featureFlags };
    }

    public getAll(): AppConfig {
        return { ...this.config };
    }

    public getLastLoadTime(): number {
        return this.lastLoadTime;
    }
}

export const configService = ConfigService.getInstance();
