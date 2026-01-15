import 'dotenv/config';
import { buildApp } from './app.js';
import { database } from './core/database/index.js';
import { configService } from './core/config/index.js';
import { logger } from './core/logger/index.js';
import { featureFlagManager } from './core/feature-flags/index.js';

/**
 * Application Entry Point
 * Proper initialization order:
 * 1. Load configuration
 * 2. Connect to database
 * 3. Build and start server
 */
async function main(): Promise<void> {
    try {
        logger.info('Starting AI Chat Backend...');

        // Log configuration (without sensitive data)
        logger.info('Configuration loaded', {
            nodeEnv: configService.get('nodeEnv'),
            port: configService.get('port'),
        });

        // Log feature flags
        const flags = featureFlagManager.getAll();
        logger.info('Feature flags', flags);

        // Connect to database
        await database.connect();

        // Build application
        const app = await buildApp();

        // Start server
        const port = configService.get('port');
        await app.listen({ port, host: '0.0.0.0' });

        logger.info(`Server started on port ${port}`);
        logger.info(`Health check: http://localhost:${port}/health`);
        logger.info(`API: http://localhost:${port}/api/v1/chats`);

        // Graceful shutdown
        const shutdown = async (signal: string) => {
            logger.info(`Received ${signal}, shutting down...`);
            await app.close();
            await database.disconnect();
            process.exit(0);
        };

        process.on('SIGTERM', () => shutdown('SIGTERM'));
        process.on('SIGINT', () => shutdown('SIGINT'));
    } catch (error) {
        logger.error('Failed to start server', { error });
        process.exit(1);
    }
}

main();
