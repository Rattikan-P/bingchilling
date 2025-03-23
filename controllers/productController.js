const Product = require('../models/product');

// แสดงสินค้าทั้งหมด
exports.getAllProducts = async (req, res) => {
  try {
    const products = await Product.findAll();  // สมมุติว่าใช้ Sequelize หรือ ORM อื่น
    res.render('product', { allProducts: products });  // ส่ง allProducts ไปยัง view
  } catch (error) {
    console.error('Error fetching all products:', error);
    res.status(500).send('Internal Server Error');
  }
};

// แสดงสินค้าตาม ID
exports.getProductById = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findById(id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.status(200).json(product);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// เพิ่มสินค้าใหม่
exports.createProduct = async (req, res) => {
  try {
    const { category_id, product_name, product_description, product_normal_price, product_price_promotion, product_images, stock_quantity } = req.body;
    const productId = await Product.create({ category_id, product_name, product_description, product_normal_price, product_price_promotion, product_images, stock_quantity });
    res.status(201).json({ message: 'Product created', productId });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// แสดงสินค้าทั้งหมดและสินค้าล่าสุด

exports.getNewArrivals = async (req, res) => {
  try {
      const products = await Product.find().sort({ created_at: -1 }).limit(3);
      res.render('home', { products });  // ส่งข้อมูลไปยัง home.ejs
  } catch (error) {
      res.status(500).json({ error: 'Internal Server Error' });
  }

};


// ตรวจสอบฟังก์ชัน getEditProductPage product-backend
// ตรวจสอบฟังก์ชัน getEditProductPage product-backend
exports.getEditProductPage = async (req, res) => {
  if (!req.session.admin) {
    return res.redirect('/login');
  }

  try {
    const productId = req.params.id;
    
    console.log('Attempting to find product with ID:', productId);
    
    const product = await Product.findByPk(productId);

    console.log('Product found:', product);

    if (!product) {
      console.log('Product not found for ID:', productId);
      return res.status(404).render('error', { 
        message: 'ไม่พบสินค้า' 
      });
    }

    const categories = await Category.findAll();

    // ดึงรูปภาพหลักของสินค้า
    const mainImage = product.product_images;

    // ดึงรูปภาพ Thumbnails ของสินค้า
    const thumbnailImages = await ProductImage.findAll({
      where: { product_id: productId },
      attributes: ['product_img_id', 'product_img_list']
    });

    // ดึงรูปภาพคำอธิบายสินค้า
    const descriptionImage = product.product_description;

    res.render('product-backend-edit', { 
      product, 
      categories,
      mainImage,
      thumbnailImages,
      descriptionImage,
      admin: req.session.admin,
      errors: [] 
    });
  } catch (error) {
    console.error('Error loading edit product page:', error);
    res.status(500).render('error', {
      message: 'เกิดข้อผิดพลาดในการโหลดหน้าแก้ไขสินค้า', 
      error: process.env.NODE_ENV === 'development' ? error : {}
    });
  }
};

// updateProduct
exports.updateProduct = async (req, res) => {
  if (!req.session.admin) {
    return res.redirect('/login');  
  }

  // กำหนด uploadDir ที่ใช้เก็บรูปภาพ
  const uploadDir = path.join(__dirname, '../public/uploads/products');
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
    console.log(`สร้างโฟลเดอร์: ${uploadDir}`);
  }

  try {
    const productId = req.params.id;
    
    // เพิ่ม log เพื่อดูข้อมูลที่ส่งมา
    console.log('Update product form data:', req.body);
    console.log('Update product files:', req.files ? Object.keys(req.files) : 'No files received');
    
    const {
      category_id,
      product_name,
      variations,
      existing_image_ids,
      current_image
    } = req.body;  

    // ตรวจสอบชื่อสินค้า
    if (!product_name || product_name.trim() === '') {
      throw new Error('Product name is required');
    }

    // สร้าง transaction
    const connection = await db.getConnection();
    await connection.beginTransaction();

    try {
      // อัปเดตข้อมูลหลักของสินค้า
      const [updateResult] = await connection.query(
        'UPDATE products SET category_id = ?, product_name = ? WHERE product_id = ?',
        [category_id, product_name.trim(), productId]
      );
      
      console.log('อัปเดตข้อมูลหลักสำเร็จ:', updateResult.affectedRows, 'แถว');

      // จัดการรูปภาพหลัก
      if (req.files && req.files.product_images) {
        const mainImage = req.files.product_images;
        const mainImageName = `product_${productId}_main_${Date.now()}.jpg`;
        const mainImagePath = path.join(uploadDir, mainImageName);
        
        // บันทึกไฟล์
        await mainImage.mv(mainImagePath);
        console.log(`บันทึกรูปหลักไปที่: ${mainImagePath}`);
        
        // อัปเดตข้อมูลในฐานข้อมูล
        await connection.query(
          'UPDATE products SET product_images = ? WHERE product_id = ?',
          [`/public/uploads/products/${mainImageName}`, productId]
        );
        console.log('อัปเดตข้อมูลรูปหลักในฐานข้อมูลสำเร็จ');
      }

      // จัดการรูปคำอธิบาย
      if (req.files && req.files.product_description) {
        const descImage = req.files.product_description;
        const descImageName = `product_${productId}_desc_${Date.now()}.jpg`;
        const descImagePath = path.join(uploadDir, descImageName);
        
        // บันทึกไฟล์
        await descImage.mv(descImagePath);
        console.log(`บันทึกรูปคำอธิบายไปที่: ${descImagePath}`);
        
        // อัปเดตข้อมูลในฐานข้อมูล
        await connection.query(
          'UPDATE products SET product_description = ? WHERE product_id = ?',
          [`/public/uploads/products/${descImageName}`, productId]
        );
        console.log('อัปเดตข้อมูลรูปคำอธิบายในฐานข้อมูลสำเร็จ');
      }

      // จัดการกับ variations
      if (variations) {
        let variationsData = variations;
        
        // ตรวจสอบว่า variations เป็น Array หรือไม่
        if (!Array.isArray(variationsData)) {
          variationsData = Object.values(variationsData);
        }
        
        console.log('Variations data:', variationsData);
        
        for (const [index, variation] of variationsData.entries()) {
          const variationName = variation.name;
          const amount = parseInt(variation.amount) || 0;
          const price = parseFloat(variation.price) || 0;
          const discount = parseInt(variation.discount) || 0;
          const discountPrice = price - (price * discount / 100);
          
          if (variation.variation_id) {
            // อัปเดต variation ที่มีอยู่
            await connection.query(
              'UPDATE product_variation SET variation_value = ?, stock_quantity = ?, price = ?, discount_percentage = ?, discount_price = ? WHERE variation_id = ?',
              [variationName, amount, price, discount, discountPrice, variation.variation_id]
            );
            console.log(`อัปเดต variation ID ${variation.variation_id} สำเร็จ`);
          } else {
            // เพิ่ม variation ใหม่
            await connection.query(
              'INSERT INTO product_variation (product_id, variation_value, stock_quantity, price, discount_percentage, discount_price) VALUES (?, ?, ?, ?, ?, ?)',
              [productId, variationName, amount, price, discount, discountPrice]
            );
            console.log(`เพิ่ม variation ใหม่ "${variationName}" สำเร็จ`);
          }
        }
        
        // ตรวจสอบหาก variations_to_delete มีค่า
        if (req.body.variations_to_delete) {
          const variationsToDelete = req.body.variations_to_delete.split(',').filter(id => id.trim() !== '');
          if (variationsToDelete.length > 0) {
            await connection.query(
              'DELETE FROM product_variation WHERE variation_id IN (?)',
              [variationsToDelete]
            );
            console.log(`ลบ variations จำนวน ${variationsToDelete.length} รายการ`);
          }
        }
      }

      // จัดการกับการอัพเดทรูปภาพ thumbnails เดิม
      if (existing_image_ids && Array.isArray(existing_image_ids)) {
        for (const imgId of existing_image_ids) {
          const updateKey = `update_thumbnail_${imgId}`;
          
          if (req.files && req.files[updateKey]) {
            console.log(`พบการอัพเดทรูป thumbnail ID: ${imgId}`);
            const thumbFile = req.files[updateKey];
            const thumbName = `product_${productId}_thumb_${imgId}_${Date.now()}.jpg`;
            const thumbPath = path.join(uploadDir, thumbName);
            
            // บันทึกไฟล์
            await thumbFile.mv(thumbPath);
            console.log(`บันทึกรูป thumbnail ที่อัพเดท ID: ${imgId} ไปที่: ${thumbPath}`);
            
            // อัพเดทในฐานข้อมูล
            await connection.query(
              'UPDATE product_images SET product_img_list = ? WHERE product_img_id = ?',
              [`/public/uploads/products/${thumbName}`, imgId]
            );
            console.log(`อัพเดทข้อมูลรูป thumbnail ID: ${imgId} ในฐานข้อมูลสำเร็จ`);
          }
        }
      }
      
      // จัดการกับรูปใหม่ (new_product_image)
      if (req.files) {
        // ตรวจสอบว่ามีการอัพโหลดไฟล์เดียวหรือหลายไฟล์
        const newImagesFiles = req.files.new_product_image;
        
        if (newImagesFiles) {
          // แปลงให้เป็น array เสมอ
          const newImages = Array.isArray(newImagesFiles) ? newImagesFiles : [newImagesFiles];
          
          console.log(`พบรูปใหม่ ${newImages.length} รูป`);
          
          for (const image of newImages) {
            const imageName = `product_${productId}_new_${Date.now()}_${Math.floor(Math.random() * 1000)}.jpg`;
            const imagePath = path.join(uploadDir, imageName);
            
            await image.mv(imagePath);
            console.log(`บันทึกรูปใหม่ไปที่: ${imagePath}`);
            
            await connection.query(
              'INSERT INTO product_images (product_id, product_img_list) VALUES (?, ?)',
              [productId, `/public/uploads/products/${imageName}`]
            );
            console.log('เพิ่มข้อมูลรูปใหม่ในฐานข้อมูลสำเร็จ');
          }
        }
      }

      // ยืนยันการทำงาน
      await connection.commit();
      console.log('Transaction committed successfully');

      // แสดงข้อความสำเร็จและเปลี่ยนเส้นทาง
      if (req.session.messages) {
        req.session.messages.success = 'อัปเดตสินค้าสำเร็จ';
      } else {
        req.session.messages = { success: 'อัปเดตสินค้าสำเร็จ' };
      }
      
      return res.redirect('/admin/product-backend');
    } catch (txError) {
      // ยกเลิกการทำงานหากเกิดข้อผิดพลาด
      await connection.rollback();
      console.error('Transaction error, rolling back:', txError);
      throw txError;
    } finally {
      // คืน connection กลับไปยัง pool
      connection.release();
    }
  } catch (error) {
    console.error('Error updating product:', error);  
    
    if (req.session.messages) {
      req.session.messages.error = 'การอัปเดตสินค้าล้มเหลว: ' + error.message;
    } else {
      req.session.messages = { error: 'การอัปเดตสินค้าล้มเหลว: ' + error.message };
    }
    
    // ดึงข้อมูลสำหรับแสดงหน้า edit อีกครั้ง
    try {
      const [productRows] = await db.query(`
        SELECT p.*, c.category_name 
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.category_id
        WHERE p.product_id = ?
      `, [req.params.id]);
      
      if (!productRows || productRows.length === 0) {
        return res.status(404).send('Product not found');
      }
      
      const product = productRows[0];
      
      // ดึงข้อมูล variations
      const [variationRows] = await db.query(
        'SELECT * FROM product_variation WHERE product_id = ?',
        [req.params.id]
      );
      
      // แยก variations ตามประเภท
      const wholeSetVariation = variationRows.find(v => v.variation_value === 'Whole set') || null;
      const singleBoxVariation = variationRows.find(v => v.variation_value === 'Single Box') || null;
      const customVariations = variationRows.filter(v => 
        v.variation_value !== 'Whole set' && v.variation_value !== 'Single Box'
      );
      
      // ดึงข้อมูลหมวดหมู่
      const [categories] = await db.query('SELECT * FROM categories');
      
      // ดึงข้อมูลรูปเพิ่มเติม
      const [product_images] = await db.query(
        'SELECT * FROM product_images WHERE product_id = ?',
        [req.params.id]
      );
      
      return res.render('product-backend-edit', {
        admin: req.session.admin,
        product,
        categories,
        product_images: product_images || [],
        wholeSetVariation,
        singleBoxVariation,
        customVariations,
        errors: [error.message || 'เกิดข้อผิดพลาดในการอัปเดตสินค้า']
      });
    } catch (renderError) {
      console.error('Error rendering edit page:', renderError);
      return res.status(500).send('Error: ' + error.message);
    }
  }
};