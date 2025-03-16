// models/productImages.js
const db = require("../config/db");

class ProductImage {
    static async findByProductId(productId) {
        try {
            const [images] = await db.query(
                "SELECT * FROM product_images WHERE product_id = ? ORDER BY image_order ASC",
                [productId]
            );
            return images;
        } catch (error) {
            console.error("Error fetching product images:", error);
            throw error;
        }
    }
};

module.exports = ProductImages;