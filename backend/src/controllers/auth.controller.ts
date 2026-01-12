import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import logger from '../config/logger';
import redis from '../config/redis';

// Mock database of clients
const CLIENTS: Record<string, string> = {
    [process.env.OAUTH_CLIENT_ID || 'your_client_id']: process.env.OAUTH_CLIENT_SECRET || 'your_client_secret'
};

export const issueToken = async (req: Request, res: Response) => {
    const { grant_type, client_id, client_secret } = req.body;

    logger.info(`OAuth Token Request: client_id=${client_id} grant_type=${grant_type}`);

    // 1. Validate Grant Type
    if (grant_type !== 'client_credentials') {
        return res.status(400).json({ error: 'unsupported_grant_type' });
    }

    // 2. Validate Credentials
    if (!client_id || !client_secret || CLIENTS[client_id] !== client_secret) {
        return res.status(401).json({ error: 'invalid_client' });
    }

    // 3. Issue Token (Simple UUID for this demo, could be JWT)
    const token = uuidv4();
    const expiresIn = 3600; // 1 hour

    // Store token in Redis for validation
    // key namespace: oauth:issued_token:{token}
    try {
        await redis.set(`oauth:issued_token:${token}`, client_id, 'EX', expiresIn);
    } catch (err) {
        logger.error('Failed to store token in Redis', err);
        return res.status(500).json({ error: 'server_error' });
    }

    // Return standard OAuth 2.0 response
    return res.json({
        access_token: token,
        token_type: 'Bearer',
        expires_in: expiresIn,
    });
};
