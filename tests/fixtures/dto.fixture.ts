import { faker } from '@faker-js/faker';

/**
 * CreateChatRequestFixture - Request body for creating a chat.
 */
export class CreateChatRequestFixture {
    title: string = faker.lorem.sentence({ min: 2, max: 5 });
}

/**
 * CompletionRequestFixture - Request body for AI completion.
 */
export class CompletionRequestFixture {
    message: string = faker.lorem.sentence({ min: 3, max: 10 });
}

/**
 * ChatsQueryFixture - Query parameters for listing chats.
 */
export class ChatsQueryFixture {
    cursor?: string = undefined;
}

/**
 * JwtPayloadFixture - JWT payload for authenticated requests.
 */
export class JwtPayloadFixture {
    userId: string = faker.string.uuid();
    email: string = faker.internet.email();
    iat: number = Math.floor(Date.now() / 1000);
    exp: number = Math.floor(Date.now() / 1000) + 3600;
}

/**
 * AuthHeadersFixture - Headers for authenticated requests.
 */
export class AuthHeadersFixture {
    authorization: string = `Bearer ${faker.string.alphanumeric(32)}`;
    'x-client-type': 'web' | 'mobile' | 'desktop' = faker.helpers.arrayElement(['web', 'mobile', 'desktop']);
    'content-type': string = 'application/json';
}

/**
 * PaginationMetaFixture - Pagination metadata in responses.
 */
export class PaginationMetaFixture {
    total: number = faker.number.int({ min: 0, max: 100 });
    nextCursor: string | null = faker.helpers.maybe(() => faker.string.uuid()) ?? null;
    hasMore: boolean = faker.datatype.boolean();
}
