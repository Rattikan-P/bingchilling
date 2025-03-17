const express = require('express');
const productController = require('../controllers/productController');

const router = express.Router();

// แสดงสินค้าทั้งหมด
router.get('/', productController.getAllProducts);

// แสดงสินค้าตาม ID
router.get('/:id', productController.getProductById);

// แสดงสินค้าที่มาใหม่
router.get('/new-arrivals', productController.getNewArrivals);

// เพิ่มสินค้าใหม่
router.post('/', productController.createProduct);

router.get('/cart', async (req, res) => {
    try {
        if (!req.session.user) {
            return res.redirect('/login');
        }

        const userId = req.session.user.user_id;

        const [cartItems] = await db.query(`
            SELECT sc.*, p.*, pv.*
            FROM shopping_cart sc
            JOIN products p ON sc.product_id = p.product_id
            LEFT JOIN product_variation pv ON sc.variation_id = pv.variation_id
            WHERE sc.user_id = ?
        `, [userId]);
        console.log("cartItems:", cartItems); // เพิ่มบรรทัดนี้

        const processedItems = cartItems.reduce((acc, item) => {
            let existingItem = acc.find(i => i.cart_id === item.cart_id);

            if (existingItem) {
                if (item.variation_id) {
                    existingItem.product.variations.push({
                        variation_id: item.variation_id,
                        variation_value: item.variation_value,
                        stock_quantity: item.stock_quantity,
                        price: item.price,
                        discount_percentage: item.discount_percentage,
                        discount_price: item.discount_price
                    });
                }
            } else {
                let newItem = {
                    cart_id: item.cart_id,
                    user_id: item.user_id,
                    product: {
                        product_id: item.product_id,
                        product_name: item.product_name,
                        product_description: item.product_description,
                        product_normal_price: item.product_normal_price,
                        product_price_promotion: item.product_price_promotion,
                        product_images: item.product_images,
                        variations: item.variation_id ? [{
                            variation_id: item.variation_id,
                            variation_value: item.variation_value,
                            stock_quantity: item.stock_quantity,
                            price: item.price,
                            discount_percentage: item.discount_percentage,
                            discount_price: item.discount_price
                        }] : []
                    },
                    quantity: item.quantity,
                    variation: item.variation,
                    added_at: item.added_at
                };
                acc.push(newItem);
            }
            return acc;
        }, []);
        console.log("processedItems:", processedItems); // เพิ่มบรรทัดนี้


        res.render('cart', { cartItems: processedItems }); // สมมติว่าคุณมีไฟล์ cart.ejs
    } catch (error) {
        console.error("Error in /cart route:", error);
        res.status(500).render('error', {
            message: 'Could not load shopping cart',
            error: process.env.NODE_ENV === 'development' ? error : {}
        });
    }
});


module.exports = router;
