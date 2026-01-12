# FarmLokal - Backend

High-performance, resilient backend built to handle large-scale data and concurrent traffic using enterprise-grade patterns.

-   **Main Documentation**: [../README.md](../README.md)
-   **Frontend Documentation**: [../frontend/README.md](../frontend/README.md)

## 🏗 Architecture & Tech Stack

| Technology | Version | Purpose |
|------------|---------|---------|
| **Node.js** | 24 | JavaScript runtime |
| **Express.js** | 4.18 | Web framework |
| **TypeScript** | 5.9 | Type safety |
| **MySQL** | 8.0 | Primary database |
| **Redis** | Latest (Alpine) | Caching & distributed locking |
| **ioredis** | 5.3 | Redis client |
| **Opossum** | 9.0 | Circuit breaker |
| **axios-retry** | 4.5 | Retry logic with backoff |
| **prom-client** | 15.1 | Prometheus metrics |
| **Swagger UI** | 5.0 | API documentation |
| **Winston** | 3.10 | Structured logging |

## 🌟 Implementation Highlights

### 1. Advanced Pagination (Cursor-Based)

**Problem**: Traditional `OFFSET` pagination degrades as offset increases  
**Solution**: Keyset pagination (Seek Method)

```sql
WHERE (price < ?) OR (price = ? AND id < ?)
ORDER BY price DESC, id DESC
LIMIT 21
```

**Benefits**:
- **Constant Time**: O(1) regardless of dataset size
- **Tested**: 1M+ records with <200ms response
- **Indexes**: Composite indexes on `(price, id)`, `(created_at, id)`

### 2. Distributed Locking (Anti-Thundering Herd)

**File**: `src/services/auth.service.ts`

**Problem**: When a cached OAuth token expires, 100 concurrent requests would all try to refresh it simultaneously.

**Solution**: Redis-based distributed lock

```typescript
const lock = await redis.set('lock:token', '1', 'EX', 10, 'NX');
if (!lock) {
    // Another process is refreshing; wait and read from cache
    await waitForRefresh();
}
```

**Benefits**:
- Only **1** request hits the OAuth provider
- Others wait then read from cache
- Prevents API quota exhaustion

### 3. Circuit Breaker Pattern

**File**: `src/services/external-api.service.ts`

**Implementation**: Opossum wraps external API calls

```typescript
new CircuitBreaker(fetchExternal, {
    timeout: 5000,
    errorThresholdPercentage: 50, // Open at 50% failure
    resetTimeout: 10000 // Try again after 10s
});
```

**States**:
- **Closed**: Normal operation
- **Open**: Fail fast with fallback response
- **Half-Open**: Test if service recovered

**Fallback**:
```json
{ "error": "Service temporarily unavailable", "data": [] }
```

### 4. Idempotency for Webhooks

**File**: `src/controllers/webhook.controller.ts`

**Pattern**: Redis-backed deduplication

```typescript
const seen = await redis.get(`webhook:seen:${idempotencyKey}`);
if (seen) {
    return res.status(200).json({ status: 'ignored' });
}
await redis.set(`webhook:seen:${idempotencyKey}`, '1', 'EX', 86400);
```

**Benefits**:
- Guarantees exactly-once processing
- Prevents duplicate charges, database writes, etc.
- 24-hour dedup window (configurable)

### 5. OAuth2 Token Management

**Files**: `src/controllers/auth.controller.ts`, `src/middleware/auth.middleware.ts`

**Features**:
- **Stateful Tokens**: Stored in Redis with TTL
- **Bearer Authentication**: Validates `Authorization` header
- **Protected Endpoints**: `/api/products/:id/external`, `/api/webhook`

**Flow**:
1. Client requests token: `POST /api/auth/token`
2. Server validates credentials and issues UUID token
3. Token stored in Redis: `oauth:issued_token:{token}`
4. Client includes token: `Authorization: Bearer {token}`
5. Middleware validates against Redis

### 6. Real-Time Metrics Streaming

**File**: `src/app.ts`

**Endpoints**:
- `GET /metrics`: Prometheus text format
- `GET /metrics/stream`: Server-Sent Events (SSE)

**SSE Implementation**:
```typescript
res.setHeader('Content-Type', 'text/event-stream');
setInterval(() => {
    res.write(`data: ${JSON.stringify(metrics)}\n\n`);
}, 2000);
```

**Metrics Exposed**:
- Node.js heap memory usage
- Event loop lag (p50, p99)
- CPU time (user, system)
- Process uptime

## 🚀 API Endpoints

### Products
-   `GET /api/products`: Paginated list (cursor, limit, search, filters)
-   `GET /api/products/:id/external`: Fetch from DummyJSON (IDs 1-194) 🔒

### System
-   `GET /health`: Health check
-   `GET /metrics`: Prometheus metrics
-   `GET /metrics/stream`: SSE metrics stream

### Auth
-   `POST /api/auth/token`: Issue OAuth2 token (client credentials)

### Webhooks
-   `POST /api/webhook`: Idempotent event listener 🔒

🔒 = Requires `Authorization: Bearer {token}`

## 🛠 Setup & Installation

### Prerequisites
-   MySQL 8.0
-   Redis

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
Copy `.env.example` to `.env` and configure:

```env
PORT=3000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=yourpassword
DB_NAME=farmlokal
REDIS_HOST=localhost
REDIS_PORT=6379
OAUTH_CLIENT_ID=farmlokal-admin
OAUTH_CLIENT_SECRET=9f4c2a8d1b9e44d6a73e2cfe9b8e6a1cdd0a8e0c7a0c4f3b2c9a6b4d8f1e3a9c
```

### 3. Initialize Database
```bash
npx ts-node src/scripts/init-db.ts  # Create tables
npx ts-node src/scripts/seed.ts     # Seed 1M records
```

### 4. Run Server
```bash
npm run dev  # Development mode with hot reload
npm run build && npm start  # Production mode
```

## 📊 Performance Optimizations

1.  **Bulk Inserts**: Seeding uses batches of 5,000 records
2.  **Foreign Key Checks Disabled**: During seeding for speed
3.  **Connection Pooling**: Reuses MySQL connections
4.  **Query Result Caching**: Redis cache-aside with 60s TTL
5.  **Indexed Queries**: All sorts use indexed columns

## 🔐 Security Features

-   **Helmet.js**: Security headers (XSS, frame options)
-   **CORS**: Configured for frontend origin
-   **Input Validation**: Celebrate (Joi) validates request schemas
-   **OAuth Protection**: Middleware enforces token on sensitive routes
-   **Network Isolation**: Docker private network for DB/Redis

## 📚 Code Structure

```
src/
├── config/          # Database, Redis, Logger, Swagger
├── controllers/     # Request handlers
├── repositories/    # Data access layer
├── services/        # Business logic (Auth, External API)
├── middleware/      # Auth, Error handling
├── routes/          # Express route definitions
├── scripts/         # DB initialization, Seeding
├── app.ts           # Express app setup
└── server.ts        # Entry point
```

## 📖 API Documentation

Once running, visit **[http://localhost:3000/api-docs](http://localhost:3000/api-docs)** for full Swagger UI with request/response schemas and live testing.

---

**Designed to showcase production-ready backend patterns.**
