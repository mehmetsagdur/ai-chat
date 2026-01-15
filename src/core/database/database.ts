import { PrismaClient } from '@prisma/client';
import { logger } from '../logger/index.js';

/**
 * Database - Singleton Pattern
 * Prisma client lifecycle management with connection pooling.
 */
class Database {
    private static instance: Database;
    private prisma: PrismaClient;
    private isConnected: boolean = false;

    private constructor() {
        this.prisma = new PrismaClient({
            log: [
                { level: 'query', emit: 'event' },
                { level: 'error', emit: 'stdout' },
                { level: 'warn', emit: 'stdout' },
            ],
        });

        // Log queries in development
        if (process.env.NODE_ENV === 'development') {
            // @ts-ignore - Prisma event typing
            this.prisma.$on('query', (e: any) => {
                logger.debug(`Query: ${e.query}`, { duration: e.duration });
            });
        }
    }

    public static getInstance(): Database {
        if (!Database.instance) {
            Database.instance = new Database();
        }
        return Database.instance;
    }

    public async connect(): Promise<void> {
        if (this.isConnected) {
            return;
        }

        try {
            await this.prisma.$connect();
            this.isConnected = true;
            logger.info('Database connected successfully');
        } catch (error) {
            logger.error('Failed to connect to database', { error });
            throw error;
        }
    }

    public async disconnect(): Promise<void> {
        if (!this.isConnected) {
            return;
        }

        try {
            await this.prisma.$disconnect();
            this.isConnected = false;
            logger.info('Database disconnected');
        } catch (error) {
            logger.error('Failed to disconnect from database', { error });
            throw error;
        }
    }

    public getClient(): PrismaClient {
        return this.prisma;
    }

    public isReady(): boolean {
        return this.isConnected;
    }
}

export const database = Database.getInstance();
export const prisma = database.getClient();
