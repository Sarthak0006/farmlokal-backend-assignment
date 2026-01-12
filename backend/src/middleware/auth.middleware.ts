import { Request, Response, NextFunction } from 'express';
import redis from '../config/redis';
import logger from '../config/logger';

export const requireAuth = async (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'unauthorized', message: 'Missing or invalid Authorization header' });
    }

    const token = authHeader.split(' ')[1];

    try {
        const clientId = await redis.get(`oauth:issued_token:${token}`);

        if (!clientId) {
            return res.status(401).json({ error: 'invalid_token', message: 'Token is invalid or expired' });
        }

        // Attach client info to request if needed
        // (req as any).user = { clientId };

        next();
    } catch (error) {
        logger.error('Error Validating Token:', error);
        return res.status(500).json({ error: 'server_error' });
    }
};
