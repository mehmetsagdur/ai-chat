import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('Seeding database...');

    // Create test user
    const user = await prisma.user.upsert({
        where: { email: 'user@example.com' },
        update: {},
        create: {
            email: 'user@example.com',
            name: 'Test User',
        },
    });
    console.log('Created user:', user.id);

    // Create test chats
    const chat1 = await prisma.chat.create({
        data: {
            title: 'Welcome Chat',
            userId: user.id,
            messages: {
                create: [
                    {
                        role: 'user',
                        content: 'Hello, AI assistant!',
                    },
                    {
                        role: 'assistant',
                        content: 'Hello! How can I help you today?',
                    },
                    {
                        role: 'user',
                        content: 'What is the weather like today?',
                    },
                    {
                        role: 'assistant',
                        content: 'I can check that for you. Based on current data, it looks like a beautiful sunny day with temperatures around 22°C.',
                    },
                ],
            },
        },
    });
    console.log('Created chat 1:', chat1.id);

    const chat2 = await prisma.chat.create({
        data: {
            title: 'Technical Discussion',
            userId: user.id,
            messages: {
                create: [
                    {
                        role: 'user',
                        content: 'Can you explain the difference between SSE and WebSockets?',
                    },
                    {
                        role: 'assistant',
                        content: 'Sure! SSE (Server-Sent Events) is a one-way communication from server to client, perfect for streaming updates. WebSockets provide full-duplex bidirectional communication. SSE is simpler and uses standard HTTP, while WebSockets use a custom protocol.',
                    },
                ],
            },
        },
    });
    console.log('Created chat 2:', chat2.id);

    // Create more chats for pagination testing
    for (let i = 3; i <= 25; i++) {
        await prisma.chat.create({
            data: {
                title: `Test Chat ${i}`,
                userId: user.id,
                messages: {
                    create: [
                        {
                            role: 'user',
                            content: `This is message ${i} for testing`,
                        },
                    ],
                },
            },
        });
    }
    console.log('Created 25 total chats for pagination testing');

    console.log('Seeding completed!');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
