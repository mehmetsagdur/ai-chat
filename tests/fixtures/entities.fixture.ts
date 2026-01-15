import { faker } from '@faker-js/faker';

/**
 * UserFixture - Mock User entity for testing.
 */
export class UserFixture {
    id: string = faker.string.uuid();
    email: string = faker.internet.email();
    name: string | null = faker.person.fullName();
    createdAt: Date = faker.date.past();
    updatedAt: Date = faker.date.recent();
}

/**
 * ChatFixture - Mock Chat entity for testing.
 */
export class ChatFixture {
    id: string = faker.string.uuid();
    title: string = faker.lorem.sentence({ min: 2, max: 5 });
    userId: string = faker.string.uuid();
    createdAt: Date = faker.date.past();
    updatedAt: Date = faker.date.recent();
}

/**
 * MessageFixture - Mock Message entity for testing.
 */
export class MessageFixture {
    id: string = faker.string.uuid();
    chatId: string = faker.string.uuid();
    role: 'user' | 'assistant' = faker.helpers.arrayElement(['user', 'assistant']);
    content: string = faker.lorem.paragraph();
    createdAt: Date = faker.date.recent();
}

/**
 * ChatWithMessagesFixture - Chat with nested messages for testing.
 */
export class ChatWithMessagesFixture extends ChatFixture {
    messages: MessageFixture[] = Array.from(
        { length: faker.number.int({ min: 1, max: 5 }) },
        () => {
            const msg = new MessageFixture();
            msg.chatId = this.id;
            return msg;
        }
    );
}
