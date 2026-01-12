import { Request, Response } from 'express';
import productRepository from '../repositories/product.repository';
import logger from '../config/logger';
import redis from '../config/redis';
import externalApiService from '../services/external-api.service';


export const getProducts = async (req: Request, res: Response) => {
    try {
        const {
            category,
            minPrice,
            maxPrice,
            search,
            limit,
            cursor,
            sortBy,
            sortOrder
        } = req.query;

        // Generate a unique cache key based on query parameters
        const cacheKey = `products:${JSON.stringify(req.query)}`;

        // 1. Check Cache
        const cachedResult = await redis.get(cacheKey);
        if (cachedResult) {
            logger.info('Serving products from cache');
            res.json(JSON.parse(cachedResult));
            return;
        }

        const result = await productRepository.findAll({
            category: category as string,
            minPrice: minPrice ? Number(minPrice) : undefined,
            maxPrice: maxPrice ? Number(maxPrice) : undefined,
            search: search as string,
            limit: limit ? Number(limit) : 20,
            cursor: cursor as string,
            sortBy: sortBy as 'price' | 'created_at' | 'name',
            sortOrder: sortOrder as 'ASC' | 'DESC',
        });

        // 2. Set Cache (TTL 60 seconds)
        // We chose a short TTL (60s) as a simple invalidation strategy. 
        // For production, we might use cache tags or explicit invalidation on updates.
        await redis.set(cacheKey, JSON.stringify(result), 'EX', 60);

        res.json(result);
    } catch (error) {
        logger.error('Error fetching products:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

export const getExternalProduct = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        // Call the resilient service
        const data = await externalApiService.getProductData(id);
        if (!data) {
            res.status(404).json({ error: 'External Product Not Found' });
            return;
        }
        res.json(data);
    } catch (error) {
        logger.error(`Error fetching external product ${req.params.id}:`, error);
        res.status(500).json({ error: 'Failed to fetch from external API' });
    }
};
