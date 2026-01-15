# AI Chat System Backend

A scalable AI Chat System Backend with runtime feature flagging, built with Fastify, TypeScript, and Prisma.

## Features

- **Feature Flagging System**: Runtime behavior control without redeployment
- **Strategy Pattern**: SSE vs JSON completion responses based on flags
- **Middleware Pipeline**: Firebase App Check → JWT Auth → Client Detection → Logging
- **Design Patterns**: DI, Service, Repository, Singleton, Strategy

## Tech Stack

- **Runtime**: Node.js with TypeScript
- **Framework**: Fastify
- **ORM**: Prisma
- **Database**: PostgreSQL
- **Streaming**: Server-Sent Events (SSE)

## Quick Start

### Prerequisites

- Node.js 18+
- Docker & Docker Compose (for database)
- npm or bun

### Step-by-Step Guide

#### 1. Setup Environment

```bash
# Install dependencies
npm install

# Copy environment file
cp .env.example .env
```

#### 2. Start Database

You can run PostgreSQL using the provided Docker Compose file:

```bash
# Start only the postgres service
docker-compose up -d postgres
```

#### 3. Setup Database Schema & Seed Data

Initialize the database schema and add test data (creates a default user):

```bash
# Push schema to database
npm run db:push

# Seed database with test user and chats
npm run db:seed
```

> **Note:** Seeding is required to generate a user for authentication.

#### 4. Start Application

```bash
# Start development server
npm run dev
```

The server will start on `http://localhost:3000`.

#### 5. Verify & Test

**Health Check:**

```bash
curl http://localhost:3000/health
```

**Make a Request (using Seeded User):**
The seed script creates a user with ID `920ea050-81e8-4b71-8ecd-4a5a1e6d29d5`. Use this to authenticate.

```bash
# Create a new chat
curl -X POST http://localhost:3000/api/v1/chats \
  -H "Authorization: Bearer user-920ea050-81e8-4b71-8ecd-4a5a1e6d29d5" \
  -H "Content-Type: application/json" \
  -d '{"title": "My First Chat"}'
```

## Docker (Full Stack)

To run the entire application (API + DB) in Docker:

```bash
# Start all services
npm run docker:up

# View logs
docker-compose logs -f api

# Stop all services
npm run docker:down
```

### Build Only

```bash
# Build Docker image
npm run docker:build
```

## Environment Variables

| Variable                | Description                  | Default |
| ----------------------- | ---------------------------- | ------- |
| `PORT`                  | Server port                  | 3000    |
| `DATABASE_URL`          | PostgreSQL connection string | -       |
| `JWT_SECRET`            | JWT signing secret           | -       |
| `STREAMING_ENABLED`     | Enable SSE streaming         | true    |
| `PAGINATION_LIMIT`      | Max items per page (10-100)  | 20      |
| `AI_TOOLS_ENABLED`      | Enable AI tool execution     | true    |
| `CHAT_HISTORY_ENABLED`  | Full vs limited history      | true    |
| `RATE_LIMIT_PER_MINUTE` | Request rate limit (10-1000) | 60      |

## API Documentation (Swagger)

The application includes built-in Swagger UI documentation.

Once the application is running (locally or in Docker), visit:
**[http://localhost:3000/documentation](http://localhost:3000/documentation)**

This interactive documentation allows you to:

- Explore all available endpoints
- View request/response schemas
- specific endpoints directly from the browser

## API Endpoints

### GET /api/v1/chats

List user's chats with pagination.

```bash
curl -X GET http://localhost:3000/api/v1/chats \
  -H "Authorization: Bearer test-token"
```

### GET /api/v1/chats/:chatId/history

Get message history for a chat.

```bash
curl -X GET http://localhost:3000/api/v1/chats/{chatId}/history \
  -H "Authorization: Bearer test-token"
```

### POST /api/v1/chats/:chatId/completion

AI completion (SSE or JSON based on feature flag).

```bash
curl -X POST http://localhost:3000/api/v1/chats/{chatId}/completion \
  -H "Authorization: Bearer test-token" \
  -H "Content-Type: application/json" \
  -d '{"message": "Hello!"}'
```

### POST /api/v1/admin/reload-flags

Reload feature flags at runtime.

```bash
curl -X POST http://localhost:3000/api/v1/admin/reload-flags
```

## Feature Flags

| Flag                    | Type    | Description                         |
| ----------------------- | ------- | ----------------------------------- |
| `STREAMING_ENABLED`     | boolean | SSE stream (true) or JSON (false)   |
| `PAGINATION_LIMIT`      | number  | Max chats per page (10-100)         |
| `AI_TOOLS_ENABLED`      | boolean | Enable mock AI tools                |
| `CHAT_HISTORY_ENABLED`  | boolean | Full (true) or last 10 (false)      |
| `RATE_LIMIT_PER_MINUTE` | number  | Requests per minute limit (10-1000) |

## Project Structure

```
src/
├── api/
│   ├── hooks/          # Middleware pipeline
│   └── routes/         # API endpoints
├── core/
│   ├── config/         # Configuration singleton
│   ├── database/       # Prisma singleton
│   ├── feature-flags/  # Feature flag manager
│   └── logger/         # Pino logger
├── dto/                # Data transfer objects
├── repositories/       # Database abstraction
├── services/           # Business logic
├── strategies/         # Strategy pattern implementations
├── app.ts              # Fastify app builder
└── index.ts            # Entry point
```

## Services

| Service    | Description         |
| ---------- | ------------------- |
| `postgres` | PostgreSQL database |
| `api`      | AI Chat Backend     |

## Unit Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

### Test Coverage

**84 Tests Total:**

| Category   | Tests | Description                                                                        |
| ---------- | ----- | ---------------------------------------------------------------------------------- |
| Unit Tests | 84    | ConfigService, FeatureFlagManager, RateLimitHook, Strategy, Services, Repositories |
| E2E Tests  | 21    | Full API endpoint testing with mocked database                                     |

#### Unit Tests

- **ConfigService**: Environment variable parsing, feature flag bounds
- **FeatureFlagManager**: Flag access, convenience methods
- **RateLimitHook**: Request counting, 429 responses, user/IP tracking
- **StrategyPattern**: Factory selection, SSE/JSON strategy switching
- **Services**: ChatService, MessageService, CompletionService, ToolService business logic
- **Repositories**: ChatRepository, MessageRepository, UserRepository

#### E2E Tests

- All API endpoints (`/api/v1/chats`, `/api/v1/chats/:chatId/history`, `/api/v1/chats/:chatId/completion`)
- Authentication and authorization
- Client type detection
- Error handling and validation

### Test Fixtures

Tests use a MockFactory pattern with fixtures for consistent test data:

```typescript
import { createMockFactory, ChatFixture, UserFixture } from "../fixtures";

const userFixture = createMockFactory(UserFixture);
const chatFixture = createMockFactory(ChatFixture);

// Create single instance
const user = userFixture.one();

// Create with overrides
const chat = chatFixture.one({ userId: user.id, title: "My Chat" });

// Create multiple
const chats = chatFixture.many(5, { userId: user.id });
```

## License

MIT
