import type { PrismaClient, User } from '@prisma/client';
import { BaseRepository } from './base.repository.js';

/**
 * User Repository - Database abstraction for User model.
 */
export class UserRepository extends BaseRepository {
    constructor(prisma: PrismaClient) {
        super(prisma);
    }

    async findById(id: string): Promise<User | null> {
        return this.prisma.user.findUnique({
            where: { id },
        });
    }

    async findByEmail(email: string): Promise<User | null> {
        return this.prisma.user.findUnique({
            where: { email },
        });
    }

    async create(data: { email: string; name?: string }): Promise<User> {
        return this.prisma.user.create({
            data,
        });
    }

    async findOrCreate(email: string, name?: string): Promise<User> {
        const existing = await this.findByEmail(email);
        if (existing) {
            return existing;
        }
        return this.create({ email, name });
    }
}
