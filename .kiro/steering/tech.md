# Technology Stack

## Framework & Core
- **NestJS** (v11) - Node.js framework with TypeScript
- **TypeScript** (v5.1) - Strict typing disabled for flexibility
- **TypeORM** (v0.3) - Database ORM
- **PostgreSQL** - Primary database

## Key Libraries
- **Validation**: class-validator, class-transformer, zod
- **Authentication**: @nestjs/jwt, @nestjs/passport, jsonwebtoken
- **Search**: @nestjs/elasticsearch, @elastic/elasticsearch
- **Caching**: ioredis (Redis client)
- **Storage**: @supabase/supabase-js
- **Payment**: @payos/node
- **Email**: nodemailer
- **Logging**: nestjs-pino, pino-http, pino-pretty
- **i18n**: nestjs-i18n
- **API Docs**: @nestjs/swagger
- **WebSockets**: @nestjs/platform-socket.io
- **Rate Limiting**: @nestjs/throttler
- **AI**: Gemini API integration

## Development Tools
- **Build**: @nestjs/cli, @swc/core (fast compilation)
- **Testing**: Jest, supertest
- **Linting**: ESLint (TypeScript, Prettier integration)
- **Formatting**: Prettier (single quotes, trailing commas)
- **Git Hooks**: Husky, lint-staged
- **Commits**: commitlint (conventional commits)

## Common Commands

### Development
```bash
npm run start:dev          # Start with hot reload
npm run start:debug        # Start with debugger
```

### Production
```bash
npm run build              # Compile TypeScript
npm run start:prod         # Run production build
```

### Code Quality
```bash
npm run lint               # Run ESLint with auto-fix
npm run format             # Format code with Prettier
```

### Testing
```bash
npm test                   # Run unit tests
npm run test:watch         # Run tests in watch mode
npm run test:cov           # Generate coverage report
npm run test:e2e           # Run end-to-end tests
```

## Configuration
- Uses `.env.dev` for development, `.env.prod` for production
- Environment validation with custom validator
- Global config module with caching
- Multi-environment support via NODE_ENV
