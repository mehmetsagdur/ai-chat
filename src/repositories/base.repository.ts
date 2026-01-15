import { PrismaClient } from '@prisma/client';

/**
 * Base Repository - Abstract class for database access abstraction.
 * Implements Repository Pattern with Dependency Injection.
 */
export abstract class BaseRepository {
    protected prisma: PrismaClient;

    constructor(prisma: PrismaClient) {
        this.prisma = prisma;
    }
}
