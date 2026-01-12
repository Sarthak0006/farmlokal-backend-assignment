import pool from '../config/database';
import logger from '../config/logger';

const TOTAL_RECORDS = 1000000;
const BATCH_SIZE = 5000;

const categories = ['Electronics', 'Clothing', 'Home', 'Garden', 'Tools', 'Automotive', 'Books', 'Toys', 'Sports', 'Beauty'];

const generateProduct = (i: number) => {
    return [
        `Product ${i}`, // name
        `This is a description for product ${i} with some random text to simulate search content.`, // description
        (Math.random() * 1000).toFixed(2), // price
        categories[Math.floor(Math.random() * categories.length)], // category
        Math.floor(Math.random() * 100), // stock
    ];
};

const seed = async () => {
    const connection = await pool.getConnection();
    logger.info(`Starting seeding of ${TOTAL_RECORDS} records...`);
    console.time('Seeding Time');

    try {
        // Disable foreign key checks and unique checks for speed
        await connection.query('SET FOREIGN_KEY_CHECKS = 0');
        await connection.query('SET UNIQUE_CHECKS = 0');
        await connection.query('SET sql_log_bin = 0'); // Disable binary logging if possible

        let processed = 0;
        while (processed < TOTAL_RECORDS) {
            const batch = [];
            const currentBatchSize = Math.min(BATCH_SIZE, TOTAL_RECORDS - processed);

            for (let i = 0; i < currentBatchSize; i++) {
                batch.push(generateProduct(processed + i));
            }

            if (batch.length > 0) {
                // Bulk insert
                const sql = 'INSERT INTO products (name, description, price, category, stock) VALUES ?';
                await connection.query(sql, [batch]);
            }

            processed += currentBatchSize;
            if (processed % 100000 === 0) {
                logger.info(`Seeded ${processed} records...`);
            }
        }

        // Re-enable checks
        await connection.query('SET FOREIGN_KEY_CHECKS = 1');
        await connection.query('SET UNIQUE_CHECKS = 1');
        await connection.query('SET sql_log_bin = 1');

        console.timeEnd('Seeding Time');
        logger.info('Database seeding completed successfully.');
        process.exit(0);
    } catch (error) {
        logger.error('Seeding failed:', error);
        process.exit(1);
    } finally {
        connection.release();
    }
};

seed();
