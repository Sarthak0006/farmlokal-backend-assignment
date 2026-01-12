import { Router } from 'express';
import { celebrate, Joi, Segments } from 'celebrate';
import { handleWebhook } from '../controllers/webhook.controller';

const router = Router();

import { requireAuth } from '../middleware/auth.middleware';

/**
 * @swagger
 * /webhook:
 *   post:
 *     summary: Receive external events
 *     tags: [Webhook]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: x-idempotency-key
 *         required: true
 *         schema:
 *           type: string
 *         description: Unique key for idempotency
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       200:
 *         description: Event received (or duplicate ignored)
 */
router.post(
    '/webhook',
    requireAuth,
    celebrate({
        [Segments.HEADERS]: Joi.object({
            'x-idempotency-key': Joi.string().required(),
        }).unknown(),
        [Segments.BODY]: Joi.object().unknown(), // Allow any body for now, or define specific schema
    }),
    handleWebhook
);

export default router;
