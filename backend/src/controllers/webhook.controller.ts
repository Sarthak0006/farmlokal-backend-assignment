import { Request, Response } from 'express';
import redis from '../config/redis';
import logger from '../config/logger';

export const handleWebhook = async (req: Request, res: Response): Promise<void> => {
    // 1. Validate Idempotency Key
    const idempotencyKey = req.headers['x-idempotency-key'] as string;

    if (!idempotencyKey) {
        res.status(400).json({ error: 'Missing Idempotency Key' });
        return;
    }

    const seenKey = `webhook:seen:${idempotencyKey}`;
    const isDuplicate = await redis.get(seenKey);

    if (isDuplicate) {
        logger.info(`Duplicate webhook event detected: ${idempotencyKey}`);
        // Return 200/202 to acknowledge receipt even if duplicate (idempotent behavior)
        res.status(200).json({ status: 'ignored', message: 'Duplicate event' });
        return;
    }

    // 2. Mark as seen (Expire after 24 hours or appropriate window)
    await redis.set(seenKey, '1', 'EX', 60 * 60 * 24);

    try {
        const payload = req.body;
        logger.info(`Processing webhook event: ${payload.type || 'unknown'}`);

        // Process event (Simulated)
        // await processEvent(payload);

        res.status(200).json({ status: 'success' });
    } catch (error) {
        logger.error('Webhook processing failed:', error);
        // If processing fails, we might want to delete the idempotency key so it can be retried?
        // Depends on if the upstream retries with same key. safely assume yes.
        await redis.del(seenKey);
        res.status(500).json({ error: 'Internal Server Error' });
    }
};
