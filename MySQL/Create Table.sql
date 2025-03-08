CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    dob DATE NOT NULL, 
    phone_number VARCHAR(10),
    address TEXT
);

CREATE TABLE user_accounts (
    account_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE admins (
    admin_id INT AUTO_INCREMENT PRIMARY KEY,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone_number VARCHAR(15)
);

CREATE TABLE admin_account (
    account_id INT AUTO_INCREMENT PRIMARY KEY,
    admin_id INT NOT NULL,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (admin_id) REFERENCES admins(admin_id) ON DELETE CASCADE
);

CREATE TABLE categories (
    category_id INT AUTO_INCREMENT PRIMARY KEY,  
    category_name VARCHAR(100) NOT NULL,         
    description TEXT                             
);

CREATE TABLE products (
    product_id INT AUTO_INCREMENT PRIMARY KEY,   
    category_id INT,                              
    product_name VARCHAR(100) NOT NULL,           
    product_description TEXT,                     
    product_normal_price DECIMAL(10, 2),          
    product_price_promotion DECIMAL(10, 2),       
    product_images VARCHAR(255),                  
    stock_quantity INT,                           
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(category_id) ON DELETE CASCADE 
);

CREATE TABLE product_variation (
    variation_id INT PRIMARY KEY AUTO_INCREMENT,  
    product_id INT,                             
    variation_value VARCHAR(100),              
    additional_price DECIMAL(10, 2) DEFAULT 0.00,  
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE
);

CREATE TABLE shopping_cart (
    cart_id INT AUTO_INCREMENT PRIMARY KEY,      
    user_id INT,                                 
    product_id INT,                              
    quantity INT,                               
    added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE, -- การเชื่อมโยงกับผู้ใช้
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE -- การเชื่อมโยงกับสินค้า
);

CREATE TABLE shipping_methods (
    shipping_id INT AUTO_INCREMENT PRIMARY KEY,
    shipping_name VARCHAR(100) NOT NULL UNIQUE, 
    shipping_price DECIMAL(10,2) NOT NULL CHECK (shipping_price >= 0)
);

CREATE TABLE orders (
    order_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    discount_amount DECIMAL(10,2) DEFAULT 0, 
    shipping_price DECIMAL(10,2) DEFAULT 0,
    total_price DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE order_details (
    order_detail_id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT,
    product_id INT,
    quantity INT CHECK (quantity > 0),
    price DECIMAL(10,2) NOT NULL, 
    final_price DECIMAL(10,2) NOT NULL, 
    FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE
);

CREATE TABLE sales_history (
    sales_id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT,
    total_revenue DECIMAL(10,2),
    sold_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE
);

CREATE TABLE contacts (
    contact_id INT AUTO_INCREMENT PRIMARY KEY,   
    user_id INT,                               
    name VARCHAR(100) NOT NULL,                  
    email VARCHAR(100) NOT NULL,                
    message TEXT NOT NULL,                       
    sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,  
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE SET NULL 
);
