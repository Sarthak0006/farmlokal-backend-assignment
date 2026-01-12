import 'dotenv/config';
import app from './app';
import logger from './config/logger';
import { checkConnection } from './config/database';
import './config/redis'; // Initialize Redis connection

const PORT = process.env.PORT || 3000;

const startServer = async () => {
    await checkConnection();

    app.listen(PORT, () => {
        logger.info(`Server is running on port ${PORT}`);
    });
};

startServer();
