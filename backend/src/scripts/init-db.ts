import fs from 'fs';
import path from 'path';
import pool from '../config/database';
import logger from '../config/logger';

const runSchema = async () => {
    try {
        const schemaPath = path.join(__dirname, 'schema.sql');
        const sql = fs.readFileSync(schemaPath, 'utf8');

        // Split by semicolon to get individual statements, filtering empty ones
        const statements = sql
            .split(';')
            .map(statement => statement.trim())
            .filter(statement => statement.length > 0);

        const connection = await pool.getConnection();

        logger.info(`Found ${statements.length} SQL statements to execute.`);

        for (const statement of statements) {
            await connection.query(statement);
        }

        connection.release();
        logger.info('Database schema initialized successfully.');
        process.exit(0);
    } catch (error) {
        logger.error('Failed to initialize database schema:', error);
        process.exit(1);
    }
};

runSchema();
