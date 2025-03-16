const db = require('../config/db');

class Order {
    static async findByUserIdWithDetails(userId) {
        try {
            const [rows] = await db.query(`
                SELECT
                    o.order_id,
                    o.total_price,
                    o.created_at,
                    o.shipping_price,
                    od.order_detail_id,
                    od.quantity,
                    od.final_price AS item_price,
                    od.variation, -- Add variation
                    p.product_id,
                    p.product_name,
                    p.product_images
                FROM orders o
                JOIN order_details od ON o.order_id = od.order_id
                JOIN products p ON od.product_id = p.product_id
                WHERE o.user_id = ?
                ORDER BY o.created_at DESC
            `, [userId]);

            // Structure the results to group order details by order_id
            const orders = {};
            rows.forEach(row => {
                if (!orders[row.order_id]) {
                    orders[row.order_id] = {
                        order_id: row.order_id,
                        total_price: row.total_price,
                        created_at: row.created_at,
                        shipping_price: row.shipping_price,
                        details: []
                    };
                }
                orders[row.order_id].details.push({
                    order_detail_id: row.order_detail_id,
                    quantity: row.quantity,
                    item_price: row.item_price,
                    product_id: row.product_id,
                    product_name: row.product_name,
                    product_images: row.product_images,
                    variation: row.variation
                });
            });

            return Object.values(orders); // Convert the object to an array of orders
        } catch (error) {
            console.error('Error fetching orders with details by user ID:', error);
            throw error;
        }
    }

}

module.exports = Order;