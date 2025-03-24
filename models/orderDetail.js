const db = require('../config/db');

class OrderDetail {
    static async create(orderDetailData) {
        try {
            const { orderId, productId, quantity, price, variations } = orderDetailData;
            
            const query = `
                INSERT INTO order_details (
                    order_id, product_id, quantity, price, variations
                ) VALUES (?, ?, ?, ?, ?)
            `;
            
            const [result] = await db.execute(query, [
                orderId, 
                productId, 
                quantity, 
                price,
                variations
            ]);
            
            return result.insertId;
        } catch (error) {
            console.error('Error creating order detail:', error);
            throw error;
        }
    }
    
    static async getOrderDetailsByOrderId(orderId) {
        try {
            const query = `
                SELECT od.*, p.product_name, p.product_images 
                FROM order_details od
                JOIN products p ON od.product_id = p.id
                WHERE od.order_id = ?
            `;
            
            const [rows] = await db.execute(query, [orderId]);
            return rows;
        } catch (error) {
            console.error('Error getting order details by order ID:', error);
            throw error;
        }
    }
}

module.exports = OrderDetail;