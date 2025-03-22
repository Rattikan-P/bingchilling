const db = require('../config/db');

class Cart {
    static async getCartItemsByUserId(userId) {
        try {
            const [rows] = await db.query(`
                SELECT
                    c.cart_id,
                    c.user_id,
                    c.product_id,
                    c.quantity,
                    c.variation_id,
                    p.product_name,
                    p.product_normal_price,
                    p.product_price_promotion,
                    p.product_images,
                    pv.variation_value AS variation_name,
                    pv.price AS variation_price,
                    pv.discount_percentage AS variation_discount_percentage,
                    pv.discount_price AS variation_discount_price
                FROM shopping_cart c
                JOIN products p ON c.product_id = p.product_id
                LEFT JOIN product_variation pv ON c.variation_id = pv.variation_id
                WHERE c.user_id = ?
            `, [userId]);
            return rows;
        } catch (error) {
            console.error('Error getting cart items by user ID:', error);
            throw error;
        }
    }

    static async clearCart(userId) {
        try {
            await db.query('DELETE FROM shopping_cart WHERE user_id = ?', [userId]);
        } catch (error) {
            console.error('Error clearing cart for user ID:', error);
            throw error;
        }
    }

    static async getCartItemsByIdsAndUserId(cartItemIds, userId) {
        try {
            if (!cartItemIds || cartItemIds.length === 0 || !userId) {
                return [];
            }
            const conditions = cartItemIds.map(() => 'c.cart_id = ?').join(' OR ');
            const query = `
                SELECT
                    c.cart_id,
                    c.user_id,
                    c.product_id,
                    c.quantity,
                    c.variation_id,
                    p.product_name,
                    p.product_normal_price,
                    p.product_price_promotion,
                    p.product_images,
                    pv.variation_value AS variation_name,
                    pv.price AS variation_price,
                    pv.discount_percentage AS variation_discount_percentage,
                    pv.discount_price AS variation_discount_price
                FROM shopping_cart c
                JOIN products p ON c.product_id = p.product_id
                LEFT JOIN product_variation pv ON c.variation_id = pv.variation_id
                WHERE (${conditions}) AND c.user_id = ?
            `;
            const values = [...cartItemIds, userId];
            const [rows] = await db.query(query, values);
            return rows;
        } catch (error) {
            console.error('Error getting cart items by IDs and user ID:', error);
            throw error;
        }
    }
    
    static async removeItems(cartItemIds, userId) {
        try {
            if (!cartItemIds || cartItemIds.length === 0 || !userId) {
                return;
            }
            const conditions = cartItemIds.map(() => 'cart_id = ?').join(' OR ');
            const query = `
                DELETE FROM shopping_cart
                WHERE (${conditions}) AND user_id = ?
            `;
            const values = [...cartItemIds, userId];
            await db.query(query, values);
        } catch (error) {
            console.error('Error removing items from cart:', error);
            throw error;
        }
    }
}

module.exports = Cart;