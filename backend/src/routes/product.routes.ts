import { Router } from 'express';
import { celebrate, Joi, Segments } from 'celebrate';
import { getProducts, getExternalProduct } from '../controllers/product.controller';

const router = Router();

/**
 * @swagger
 * /api/products:
 *   get:
 *     summary: Retrieve a list of products
 *     tags: [Products]
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search term for name or description
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         description: Filter by category
 *       - in: query
 *         name: minPrice
 *         schema:
 *           type: number
 *         description: Minimum price
 *       - in: query
 *         name: maxPrice
 *         schema:
 *           type: number
 *         description: Maximum price
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Number of items to return
 *       - in: query
 *         name: cursor
 *         schema:
 *           type: string
 *         description: Cursor for pagination
 *     responses:
 *       200:
 *         description: A list of products
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Product'
 *                 nextCursor:
 *                   type: string
 *                   nullable: true
 */
router.get(
    '/',
    celebrate({
        [Segments.QUERY]: Joi.object({
            category: Joi.string().optional(),
            minPrice: Joi.number().min(0).optional(),
            maxPrice: Joi.number().min(0).optional(),
            search: Joi.string().allow('').optional(),
            limit: Joi.number().min(1).max(100).default(20),
            cursor: Joi.string().optional(),
            sortBy: Joi.string().valid('price', 'created_at', 'name').default('created_at'),
            sortOrder: Joi.string().valid('ASC', 'DESC').default('DESC'),
        }),
    }),
    getProducts
);

import { requireAuth } from '../middleware/auth.middleware';

/**
 * @swagger
 * /api/products/{id}/external:
 *   get:
 *     summary: Fetch product details from External API (Circuit Breaker demo)
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Product ID
 *     responses:
 *       200:
 *         description: External product data
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: External API failure or Circuit Breaker Open
 */
router.get('/:id/external', requireAuth, getExternalProduct);

export default router;
