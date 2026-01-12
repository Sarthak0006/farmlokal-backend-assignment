import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { errors } from 'celebrate';
import logger from './config/logger';
import productRoutes from './routes/product.routes';
import webhookRoutes from './routes/webhook.routes';
import authRoutes from './routes/auth.routes';
import client from 'prom-client';
import swaggerUi from 'swagger-ui-express';
import { specs } from './config/swagger';

// Create a Registry which registers the metrics
const register = new client.Registry();
// Add a default label which is added to all metrics
register.setDefaultLabels({
    app: 'farmlokal-backend'
});
// Enable the collection of default metrics
client.collectDefaultMetrics({ register });

const app: Express = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, res, next) => {
    logger.http(`${req.method} ${req.url}`);
    next();
});

/**
 * @swagger
 * /health:
 *   get:
 *     summary: Health check endpoint
 *     description: Returns the current health status of the service
 *     tags: [System]
 *     responses:
 *       200:
 *         description: Service is healthy
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/HealthCheck'
 */
app.get('/health', (req: Request, res: Response) => {
    res.status(200).json({ status: 'UP', timestamp: new Date().toISOString() });
});

/**
 * @swagger
 * /metrics:
 *   get:
 *     summary: Prometheus metrics endpoint
 *     description: |
 *       Exposes application metrics in Prometheus format including:
 *       - Process metrics (CPU, memory usage)
 *       - Node.js metrics (event loop lag, active handles)
 *       - Custom application metrics
 *     tags: [System]
 *     responses:
 *       200:
 *         description: Metrics in Prometheus text-based exposition format
 *         content:
 *           text/plain:
 *             schema:
 *               type: string
 *             example: |
 *               # HELP process_cpu_user_seconds_total Total user CPU time spent in seconds.
 *               # TYPE process_cpu_user_seconds_total counter
 *               process_cpu_user_seconds_total 0.156
 *               
 *               # HELP process_resident_memory_bytes Resident memory size in bytes.
 *               # TYPE process_resident_memory_bytes gauge
 *               process_resident_memory_bytes 45678592
 *               
 *               # HELP nodejs_eventloop_lag_seconds Lag of event loop in seconds.
 *               # TYPE nodejs_eventloop_lag_seconds gauge
 *               nodejs_eventloop_lag_seconds 0.001234
 */
app.get('/metrics', async (req: Request, res: Response) => {
    res.setHeader('Content-Type', register.contentType);
    res.send(await register.metrics());
});

// /**
//  * @swagger
//  * /metrics/stream:
//  *   get:
//  *     summary: Real-time metrics stream (Server-Sent Events)
//  *     description: |
//  *       Server-Sent Events (SSE) endpoint that streams metrics in real-time.
//  *       Updates are sent every 2 seconds.
//  *       
//  *       **Usage:**
//  *       - Connect using EventSource API in browser
//  *       - Each event contains metrics in Prometheus format with timestamp
//  *       - Connection stays open until client disconnects
//  *     tags: [System]
//  *     responses:
//  *       200:
//  *         description: Event stream of metrics updates
//  *         content:
//  *           text/event-stream:
//  *             schema:
//  *               type: string
//  *             example: |
//  *               data: {"metrics":"# HELP process_cpu_user_seconds_total...","timestamp":"2026-01-13T00:41:45.123Z"}
//  *               
//  *               data: {"metrics":"# HELP process_cpu_user_seconds_total...","timestamp":"2026-01-13T00:41:47.456Z"}
//  */
app.get('/metrics/stream', async (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('Access-Control-Allow-Origin', '*');

    const sendMetrics = async () => {
        const metrics = await register.metrics();
        res.write(`data: ${JSON.stringify({ metrics, timestamp: new Date().toISOString() })}\n\n`);
    };

    // Send initial metrics
    await sendMetrics();

    // Send metrics every 2 seconds
    const interval = setInterval(sendMetrics, 2000);

    // Cleanup on client disconnect
    req.on('close', () => {
        clearInterval(interval);
        res.end();
    });
});

// Swagger UI
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs));

// Routes
app.use('/api/products', productRoutes);
app.use('/', webhookRoutes);
app.use('/api/auth', authRoutes); // Internal OAuth Server

// Celebrate error handler
app.use(errors());

// Global Error Handler
app.use((err: any, req: Request, res: Response, next: express.NextFunction) => {
    logger.error(`Unhandled Error: ${err.message}`);
    res.status(500).json({ error: 'Internal Server Error' });
});

export default app;
