import axios from 'axios';
import redis from '../config/redis';
import logger from '../config/logger';

interface TokenResponse {
    access_token: string;
    expires_in: number;
    token_type: string;
}

class AuthService {
    private readonly tokenKey = 'oauth:access_token';
    private readonly lockKey = 'oauth:token_lock';
    private readonly authUrl = process.env.OAUTH_TOKEN_URL || 'https://mock-oauth-server.com/token';
    private readonly clientId = process.env.OAUTH_CLIENT_ID || 'client-id';
    private readonly clientSecret = process.env.OAUTH_CLIENT_SECRET || 'client-secret';

    /**
     * Retrieves a valid access token.
     * Checks Redis cache first. If missing/expired, fetches a new one.
     * Uses a lock to prevent concurrent fetches (Idempotency).
     */
    async getAccessToken(): Promise<string> {
        // 1. Check Cache
        const cachedToken = await redis.get(this.tokenKey);
        if (cachedToken) {
            return cachedToken;
        }

        // 2. Acquire Lock to prevent thundering herd
        const acquiredLock = await this.acquireLock();

        if (!acquiredLock) {
            // If we couldn't get the lock, it means another process is fetching the token.
            // Wait and retry reading from cache.
            logger.info('Waiting for token refresh lock...');
            await this.waitForToken();
            const token = await redis.get(this.tokenKey);
            if (!token) {
                throw new Error('Failed to retrieve token after waiting for lock release.');
            }
            return token;
        }

        try {
            // 3. Double-check cache inside lock (in case it was updated just before we got lock)
            const doubleCheck = await redis.get(this.tokenKey);
            if (doubleCheck) {
                return doubleCheck;
            }

            // 4. Fetch from Provider
            logger.info('Fetching new Access Token from OAuth Provider...');
            const response = await axios.post<TokenResponse>(
                this.authUrl,
                new URLSearchParams({
                    grant_type: 'client_credentials',
                    client_id: this.clientId,
                    client_secret: this.clientSecret,
                }),
                {
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    timeout: 5000,
                }
            );

            const { access_token, expires_in } = response.data;

            // 5. Cache Token (with slight buffer to avoid edge cases near expiry)
            const ttl = Math.max(expires_in - 60, 60); // Ensure at least 60s
            await redis.set(this.tokenKey, access_token, 'EX', ttl);

            logger.info(`Token cached with TTL: ${ttl}s`);

            return access_token;
        } catch (error) {
            logger.error('Error fetching access token:', error);
            throw error;
        } finally {
            // 6. Release Lock
            await redis.del(this.lockKey);
        }
    }

    /* Simple Redis Lock Implementation */
    private async acquireLock(): Promise<boolean> {
        // SETNX with expiry of 10s to prevent deadlocks if process crashes
        const result = await redis.set(this.lockKey, 'locked', 'EX', 10, 'NX');
        return result === 'OK';
    }

    /* Polling backup for waiting for token refresh */
    private async waitForToken(retries = 20, delay = 500): Promise<void> {
        for (let i = 0; i < retries; i++) {
            const isLocked = await redis.exists(this.lockKey);
            if (!isLocked) return; // Lock released
            await new Promise((r) => setTimeout(r, delay));
        }
    }
}

export default new AuthService();
