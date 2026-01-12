import { Router } from 'express';
import { celebrate, Joi } from 'celebrate';
import { issueToken } from '../controllers/auth.controller';

const router = Router();

/**
 * @swagger
 * /api/auth/token:
 *   post:
 *     summary: Issue OAuth2 Access Token (Client Credentials)
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - grant_type
 *               - client_id
 *               - client_secret
 *             properties:
 *               grant_type:
 *                 type: string
 *                 default: client_credentials
 *               client_id:
 *                 type: string
 *               client_secret:
 *                 type: string
 *     responses:
 *       200:
 *         description: Access Token
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 access_token:
 *                   type: string
 *                 expires_in:
 *                   type: integer
 */
router.post(
    '/token',
    celebrate({
        body: Joi.object({
            grant_type: Joi.string().required(),
            client_id: Joi.string().required(),
            client_secret: Joi.string().required(),
        }),
    }),
    issueToken
);

export default router;
