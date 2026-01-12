import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import logger from './logger';

dotenv.config();

const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'rootpassword',
    database: process.env.DB_NAME || 'farmlokal',
    port: parseInt(process.env.DB_PORT || '3306'),
    waitForConnections: true,
    connectionLimit: 10,
    maxIdle: 10,
    idleTimeout: 60000,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
});

export const checkConnection = async () => {
    try {
        const connection = await pool.getConnection();
        logger.info('MySQL Database Connected Successfully.');
        connection.release();
    } catch (error) {
        logger.error('MySQL Database Connection Failed:', error);
        process.exit(1);
    }
};

export default pool;
