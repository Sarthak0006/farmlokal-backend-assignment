import { PoolConnection, RowDataPacket } from 'mysql2/promise';
import pool from '../config/database';
import logger from '../config/logger';

export interface ProductFilter {
    category?: string;
    minPrice?: number;
    maxPrice?: number;
    search?: string;
    limit?: number;
    cursor?: string; // Encoded cursor
    sortBy?: 'price' | 'created_at' | 'updated_at' | 'name';
    sortOrder?: 'ASC' | 'DESC';
}

export interface Product {
    id: number;
    name: string;
    description: string;
    price: number;
    category: string;
    stock: number;
    created_at: Date;
    updated_at: Date;
}

class ProductRepository {

    /**
     * Decodes the cursor string into its components.
     * Cursor format: base64(val:id)
     */
    private decodeCursor(cursor: string): { val: string | number, id: number } | null {
        try {
            const decoded = Buffer.from(cursor, 'base64').toString('utf-8');
            const lastColonIndex = decoded.lastIndexOf(':');
            const valStr = decoded.substring(0, lastColonIndex);
            const idStr = decoded.substring(lastColonIndex + 1);

            const val = isNaN(Number(valStr)) ? valStr : Number(valStr);
            return { val, id: Number(idStr) };
        } catch (e) {
            return null;
        }
    }

    /**
     * Encodes the last item's sort value and id into a cursor.
     */
    private encodeCursor(val: string | number | Date, id: number): string {
        // Handle Date objects if necessary
        const valString = val instanceof Date ? val.toISOString() : String(val);
        return Buffer.from(`${valString}:${id}`).toString('base64');
    }

    async findAll(filter: ProductFilter) {
        const {
            category,
            minPrice,
            maxPrice,
            search,
            limit = 20,
            cursor,
            sortBy = 'created_at',
            sortOrder = 'DESC'
        } = filter;

        const connection = await pool.getConnection();
        try {
            let query = `SELECT * FROM products WHERE 1=1`;
            const params: any[] = [];

            // 1. Filtering
            if (category) {
                query += ` AND category = ?`;
                params.push(category);
            }
            if (minPrice !== undefined) {
                query += ` AND price >= ?`;
                params.push(minPrice);
            }
            if (maxPrice !== undefined) {
                query += ` AND price <= ?`;
                params.push(maxPrice);
            }
            if (search && search.trim() !== '') {
                // Fulltext search on name and description
                // Note: Requires FULLTEXT index on (name, description)
                query += ` AND MATCH(name, description) AGAINST(? IN NATURAL LANGUAGE MODE)`;
                params.push(search);
            }

            // 2. Cursor Pagination Logic
            // Efficient seeking method: (col < cursor_val) OR (col = cursor_val AND id < cursor_id) for DESC
            if (cursor) {
                const decoded = this.decodeCursor(cursor);
                if (decoded) {
                    const op = sortOrder === 'DESC' ? '<' : '>';
                    const opEq = sortOrder === 'DESC' ? '<' : '>'; // For the tie-breaker ID, usually follow same direction or always ASC? 
                    // Standard approach:
                    // DESC: (price < last_price) OR (price = last_price AND id < last_id)
                    // ASC:  (price > last_price) OR (price = last_price AND id > last_id)

                    // Note: Ideally secondary sort (ID) should always be unique and deterministic.
                    // Let's assume ID sort matches main sort direction for simplicity in seeking "after".

                    let cursorVal: string | number | Date = decoded.val;
                    if (sortBy === 'created_at' || sortBy === 'updated_at') {
                        cursorVal = new Date(decoded.val);
                    }

                    query += ` AND (${sortBy} ${op} ? OR (${sortBy} = ? AND id ${op} ?))`;
                    params.push(cursorVal, cursorVal, decoded.id);
                }
            }

            // 3. Sorting & limit
            query += ` ORDER BY ${sortBy} ${sortOrder}, id ${sortOrder} LIMIT ?`;
            // Fetch limit + 1 to know if there is a next page
            params.push(limit + 1);

            logger.info(`DB QUERY: ${query}`);
            logger.info(`DB PARAMS: ${JSON.stringify(params)}`);

            const [rows] = await connection.query<RowDataPacket[]>(query, params);

            const products = rows as Product[];
            let nextCursor = null;

            if (products.length > limit) {
                const nextItem = products.pop(); // Remove the extra item
                // The last item in the *returned* list (now length === limit) is the cursor for next page
                const lastItem = products[products.length - 1];
                if (lastItem) {
                    nextCursor = this.encodeCursor(lastItem[sortBy], lastItem.id);
                }
            }

            return {
                data: products,
                nextCursor,
            };

        } finally {
            connection.release();
        }
    }
}

export default new ProductRepository();
