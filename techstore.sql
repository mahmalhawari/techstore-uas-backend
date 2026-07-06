-- ============================================
-- TechStore Database Schema & Seed
-- UAS Web Programming 2 - 2026
-- ============================================

CREATE DATABASE IF NOT EXISTS techstore_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE techstore_db;

CREATE TABLE IF NOT EXISTS users (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(100) NOT NULL,
  email      VARCHAR(150) NOT NULL UNIQUE,
  password   VARCHAR(255) NOT NULL,
  phone      VARCHAR(20)  DEFAULT NULL,
  address    TEXT         DEFAULT NULL,
  role       ENUM('user','admin') NOT NULL DEFAULT 'user',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS categories (
  id   INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  icon VARCHAR(10)  DEFAULT '📦'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS products (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  name           VARCHAR(200) NOT NULL,
  category_id    INT          NOT NULL,
  price          BIGINT       NOT NULL,
  original_price BIGINT       DEFAULT NULL,
  image          TEXT         DEFAULT NULL,
  rating         DECIMAL(2,1) DEFAULT 0.0,
  reviews        INT          DEFAULT 0,
  stock          INT          NOT NULL DEFAULT 0,
  badge          VARCHAR(50)  DEFAULT NULL,
  description    TEXT         DEFAULT NULL,
  specs          JSON         DEFAULT NULL,
  is_active      TINYINT(1)   NOT NULL DEFAULT 1,
  created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS carts (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT NOT NULL,
  product_id INT NOT NULL,
  quantity   INT NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY unique_cart (user_id, product_id),
  FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS orders (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  tx_id          VARCHAR(50)  NOT NULL UNIQUE,
  user_id        INT          NOT NULL,
  total          BIGINT       NOT NULL,
  status         ENUM('Diproses','Dikirim','Selesai','Dibatalkan') NOT NULL DEFAULT 'Diproses',
  payment_method VARCHAR(50)  NOT NULL DEFAULT 'Transfer Bank',
  ship_name      VARCHAR(100) NOT NULL,
  ship_phone     VARCHAR(20)  NOT NULL,
  ship_address   TEXT         NOT NULL,
  ship_city      VARCHAR(100) NOT NULL,
  ship_postal    VARCHAR(10)  NOT NULL,
  notes          TEXT         DEFAULT NULL,
  created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS order_items (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  order_id   INT          NOT NULL,
  product_id INT          NOT NULL,
  name       VARCHAR(200) NOT NULL,
  price      BIGINT       NOT NULL,
  quantity   INT          NOT NULL,
  image      TEXT         DEFAULT NULL,
  FOREIGN KEY (order_id)   REFERENCES orders(id)   ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- SEED categories
INSERT INTO categories (name, icon) VALUES
  ('Laptop','💻'),('Smartphone','📱'),('Audio','🎧'),
  ('Tablet','📟'),('Wearable','⌚'),('Aksesoris','🖱️'),
  ('Monitor','🖥️'),('Drone','🚁'),('Kamera','📷')
ON DUPLICATE KEY UPDATE icon = VALUES(icon);

-- SEED admin (password: admin123)
INSERT INTO users (name, email, password, role) VALUES
  ('Admin TechStore','admin@techstore.com',
   '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lh7y','admin')
ON DUPLICATE KEY UPDATE role='admin';

-- SEED products
INSERT INTO products (name,category_id,price,original_price,image,rating,reviews,stock,badge,description,specs) VALUES
('MacBook Pro M3 16"',1,29999000,34999000,'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=600&q=80',4.9,128,15,'Best Seller','Laptop profesional dengan chip Apple M3, layar Liquid Retina XDR 16 inci, RAM 18GB, SSD 512GB.','["Apple M3 Pro Chip","RAM 18GB Unified","SSD 512GB","Layar 16\\" Liquid Retina XDR","Baterai hingga 22 jam","macOS Sonoma"]'),
('iPhone 15 Pro Max',2,21999000,23999000,'https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=600&q=80',4.8,256,20,'New','iPhone terbaru dengan chip A17 Pro, kamera 48MP dengan Tetraprism telephoto.','["Chip A17 Pro","Kamera 48MP Triple","Layar 6.7\\" Super Retina XDR","Dynamic Island","USB-C Thunderbolt","iOS 17"]'),
('Samsung Galaxy S24 Ultra',2,19999000,21999000,'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=600&q=80',4.7,189,25,'Hot','Samsung flagship dengan Snapdragon 8 Gen 3, S Pen terintegrasi, kamera 200MP.','["Snapdragon 8 Gen 3","Kamera 200MP Quad","Layar 6.8\\" Dynamic AMOLED","S Pen Included","RAM 12GB","Baterai 5000mAh"]'),
('Sony WH-1000XM5',3,5499000,6499000,'https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?w=600&q=80',4.8,342,30,'Sale','Headphone over-ear premium dengan Active Noise Cancelling terbaik di kelasnya.','["ANC Industry-Leading","Hi-Res Audio","Baterai 30 jam","Multipoint 2 device","30 menit = 3 jam charge","Lipat kompak"]'),
('iPad Pro M2 12.9"',4,18499000,20499000,'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=600&q=80',4.7,97,12,NULL,'iPad terpowerful dengan chip M2, layar Liquid Retina XDR 12.9 inci dengan ProMotion 120Hz.','["Apple M2 Chip","Layar 12.9\\" Liquid Retina XDR","ProMotion 120Hz","Face ID","USB-C Thunderbolt","5G Ready"]'),
('ASUS ROG Zephyrus G14',1,22999000,25999000,'https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=600&q=80',4.6,74,8,'Gaming','Laptop gaming ultra-tipis dengan AMD Ryzen 9 dan GPU NVIDIA RTX 4070.','["AMD Ryzen 9 7940HS","NVIDIA RTX 4070 8GB","RAM 32GB DDR5","SSD 1TB NVMe","Layar 14\\" QHD 165Hz","AniMe Matrix Display"]'),
('Apple Watch Series 9',5,7999000,8999000,'https://images.unsplash.com/photo-1434493789847-2f02dc6ca35d?w=600&q=80',4.7,203,22,'New','Smartwatch terbaru Apple dengan chip S9, fitur Double Tap baru.','["Chip Apple S9","Double Tap Gesture","Always-On Retina","ECG & Blood Oxygen","WatchOS 10","Water Resistant 50m"]'),
('Logitech MX Master 3S',6,1499000,1799000,'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=600&q=80',4.8,415,50,'Best Value','Mouse wireless premium untuk produktivitas, sensor 8000 DPI, scroll MagSpeed ultra-cepat.','["Sensor 8000 DPI","MagSpeed Scroll","3 Device Multipairing","USB-C Rechargeable","Baterai 70 hari","Ergonomic Design"]'),
('Samsung 4K OLED 55"',7,16999000,19999000,'https://images.unsplash.com/photo-1593642702821-c8da6771f0c6?w=600&q=80',4.6,56,7,'Sale','Smart TV OLED 4K dengan panel QD-OLED terbaik, refresh rate 144Hz.','["Panel QD-OLED 4K","144Hz Refresh Rate","HDR10+ & Dolby Vision","4x HDMI 2.1","Tizen Smart OS","Game Bar"]'),
('DJI Mini 4 Pro',8,13499000,14999000,'https://images.unsplash.com/photo-1473968512647-3e447244af8f?w=600&q=80',4.8,88,10,'New','Drone mini bawah 250g dengan kamera 4K/60fps, Omnidirectional obstacle sensing.','["Kamera 4K/60fps HDR","Omnidirectional Sensing","ActiveTrack 360","Terbang 34 menit","Transmisi 20km","Berat hanya 249g"]'),
('Keychron Q1 Pro',6,2199000,2599000,'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600&q=80',4.7,167,18,NULL,'Keyboard mechanical wireless premium dengan body aluminum solid, hot-swappable switches.','["Aluminum Alloy Body","Gateron G Pro Red Switch","Hot-Swappable","RGB Backlight","Bluetooth 5.1","USB-C Wired/Wireless"]'),
('GoPro Hero 12 Black',9,6499000,7499000,'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=600&q=80',4.6,134,16,NULL,'Action camera 5.3K ultra-wide dengan HyperSmooth 6.0 stabilization, waterproof 10m.','["Video 5.3K 60fps","HyperSmooth 6.0","Foto 27MP","Waterproof 10m","Layar Touch Front & Rear","Enduro Battery"]');
