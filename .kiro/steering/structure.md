# Project Structure

## Root Layout
```
ecommerce-backend-course/
├── src/                    # Application source code
├── test/                   # E2E tests
├── dist/                   # Compiled output
├── files/                  # File uploads storage
├── node_modules/           # Dependencies
├── .husky/                 # Git hooks
└── .github/workflows/      # CI/CD pipelines
```

## Source Organization (`src/`)

### Core Directories

**`src/app/`** - Feature modules (domain-driven)
- Each module has its own folder with:
  - `*.controller.ts` - HTTP endpoints
  - `*.service.ts` - Business logic
  - `*.module.ts` - Module definition
  - `dto/` - Data transfer objects
  - `entities/` - TypeORM entities

**`src/core/`** - Cross-cutting concerns
- `decorators/` - Custom decorators
- `filters/` - Exception filters
- `guards/` - Route guards
- `interceptors/` - Request/response interceptors
- `middleware/` - Express middleware (e.g., correlation ID)

**`src/shared/`** - Shared utilities
- `constants/` - Application constants
- `dto/` - Shared DTOs
- `helpers/` - Helper functions
- `types/` - TypeScript types
- `utils/` - Utility functions
- `validators/` - Custom validators

**`src/config/`** - Configuration modules
- Database, logger, throttler, i18n setup
- Environment validation
- Configuration loaders

**`src/bootstrap/`** - Application initialization
- `setup-app.ts` - App configuration (CORS, cookies, pipes)
- `setup-swagger.ts` - API documentation setup

**`src/swagger/`** - OpenAPI documentation helpers

**`src/i18n/`** - Internationalization resources

## Module Architecture

Feature modules follow NestJS conventions:
1. **Controller** - Handles HTTP requests, defines routes
2. **Service** - Contains business logic
3. **Module** - Declares dependencies and exports
4. **DTOs** - Request/response validation schemas
5. **Entities** - Database models with TypeORM decorators

## Key Modules
- `auth` - Authentication (JWT, sessions)
- `user` - User management
- `category` - Product categories
- `product` - Product catalog
- `product-image` - Product images
- `order` - Order processing
- `payment` - Payment integration
- `coupon` - Discount coupons
- `wishlist` - User wishlists
- `profile` - User profiles
- `account` - Account management
- `email` - Email notifications
- `session` - Session management
- `dashboard` - Admin dashboard
- `chatbot` - AI chatbot
- `i18n` - Translation management

## Configuration Files
- `tsconfig.json` - TypeScript config (decorators, CommonJS)
- `eslint.config.mjs` - ESLint rules (TypeScript, Prettier)
- `.prettierrc` - Code formatting (single quotes, trailing commas)
- `nest-cli.json` - NestJS CLI configuration
- `commitlint.config.ts` - Conventional commit rules
- `docker-compose.yml` - Local development services
- `Dockerfile` - Production container build
