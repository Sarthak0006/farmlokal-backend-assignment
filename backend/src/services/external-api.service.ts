import axios, { AxiosInstance } from 'axios';
import axiosRetry from 'axios-retry';
import CircuitBreaker from 'opossum';
import logger from '../config/logger';
import authService from './auth.service';

class ExternalApiService {
    private client: AxiosInstance;
    private breaker: CircuitBreaker;

    constructor() {
        this.client = axios.create({
            baseURL: process.env.EXTERNAL_API_URL || 'https://dummyjson.com',
            timeout: 5000,
        });

        // 1. Resilience: Retries with Exponential Backoff
        axiosRetry(this.client, {
            retries: 3,
            retryDelay: axiosRetry.exponentialDelay,
            retryCondition: (error) => {
                // Retry on network errors or 5xx status codes
                return axiosRetry.isNetworkOrIdempotentRequestError(error) || (error.response?.status ? error.response.status >= 500 : false);
            },
            onRetry: (retryCount, error, requestConfig) => {
                logger.warn(`Retry attempt #${retryCount} for ${requestConfig.url}: ${error.message}`);
            },
        });

        // 2. Resilience: Circuit Breaker
        // Wraps the fetch method
        this.breaker = new CircuitBreaker(this.fetchDataRaw.bind(this), {
            timeout: 5000, // If function takes longer than 5 seconds, trigger failure
            errorThresholdPercentage: 50, // When 50% of requests fail, open circuit
            resetTimeout: 10000, // After 10 seconds, try again (Half-Open)
        });

        this.breaker.fallback(() => {
            logger.error('Circuit Breaker OPEN - Fallback triggered');
            return { error: 'Service temporarily unavailable', data: [] };
        });

        this.breaker.on('open', () => logger.warn('Circuit Breaker status: OPEN'));
        this.breaker.on('halfOpen', () => logger.warn('Circuit Breaker status: HALF-OPEN'));
        this.breaker.on('close', () => logger.info('Circuit Breaker status: CLOSED'));
    }

    /**
     * Public method to get data. Use this one.
     */
    public async getProductData(productId: string) {
        return this.breaker.fire(productId);
    }

    /**
     * Internal method that performs the actual request.
     * Wrapped by Circuit Breaker.
     */
    private async fetchDataRaw(productId: string) {
        // Get Token (automatically handles caching/refresh)
        const token = await authService.getAccessToken();

        // NOTE: DummyJSON only supports IDs 1-194. 
        // Any ID > 194 will naturally return 404, but we log this for clarity in this demo.
        if (Number(productId) > 194) {
            logger.info(`Requesting ID ${productId} which is outside DummyJSON's coverage (1-194). Expecting 404.`);
        }

        try {
            const response = await this.client.get(`/products/${productId}`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            return response.data;
        } catch (error: any) {
            if (error.response && error.response.status === 404) {
                logger.warn(`External Product ${productId} not found (404).`);
                return null;
            }
            throw error; // Let Circuit Breaker handle other errors
        }
    }
}

export default new ExternalApiService();
