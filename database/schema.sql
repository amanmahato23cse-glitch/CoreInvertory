-- ============================================
-- CoreInventory Complete Database Schema
-- Run this in MySQL Workbench
-- ============================================

CREATE DATABASE IF NOT EXISTS coreinventory;
USE coreinventory;

-- ============================================
-- 1. USERS TABLE (Authentication)
-- ============================================
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role ENUM('inventory_manager','warehouse_staff') DEFAULT 'warehouse_staff',
  avatar_url VARCHAR(500),
  otp VARCHAR(10),
  otp_expires DATETIME,
  is_active TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- 2. PRODUCTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  sku VARCHAR(100) UNIQUE NOT NULL,
  category VARCHAR(100),
  unit VARCHAR(50) DEFAULT 'pcs',
  stock INT DEFAULT 0,
  min_stock INT DEFAULT 10,
  image_url VARCHAR(500),
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================
-- 3. WAREHOUSES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS warehouses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  location VARCHAR(255),
  capacity INT DEFAULT 1000,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- 4. RECEIPTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS receipts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  supplier VARCHAR(255),
  quantity INT NOT NULL,
  unit_cost DECIMAL(10,2) DEFAULT 0,
  status ENUM('draft','waiting','ready','done','canceled') DEFAULT 'done',
  notes TEXT,
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================
-- 5. DELIVERIES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS deliveries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  customer VARCHAR(255),
  quantity INT NOT NULL,
  unit_price DECIMAL(10,2) DEFAULT 0,
  status ENUM('draft','waiting','ready','done','canceled') DEFAULT 'done',
  notes TEXT,
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================
-- 6. TRANSFERS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS transfers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  from_location VARCHAR(255) NOT NULL,
  to_location VARCHAR(255) NOT NULL,
  quantity INT NOT NULL,
  status ENUM('draft','waiting','ready','done','canceled') DEFAULT 'done',
  notes TEXT,
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================
-- 7. ADJUSTMENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS adjustments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  previous_quantity INT NOT NULL,
  new_quantity INT NOT NULL,
  difference INT NOT NULL,
  reason VARCHAR(500),
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================
-- 8. ACTIVITY LOG TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS activity_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  type ENUM('receipt','delivery','transfer','adjustment','product','auth') NOT NULL,
  description TEXT NOT NULL,
  reference_id INT,
  user_id INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================
-- SEED DATA
-- ============================================

-- Default users (password: 'password123' bcrypt hashed)
-- Plain text passwords for testing:
-- manager@core.com : manager123
-- staff@core.com   : staff123
INSERT INTO users (name, email, password, role) VALUES
('Admin Manager', 'manager@core.com', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'inventory_manager'),
('Warehouse Staff', 'staff@core.com',  '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'warehouse_staff');

-- Warehouses
INSERT INTO warehouses (name, location, capacity) VALUES
('Main Warehouse', 'Building A, Floor 1', 5000),
('Production Floor', 'Building B, Floor 2', 2000),
('Cold Storage', 'Building C, Basement', 1000);

-- Products
INSERT INTO products (name, sku, category, unit, stock, min_stock, description) VALUES
('Steel Rods', 'STL-001', 'Raw Materials', 'kg', 250, 50, 'High grade carbon steel rods for construction'),
('Office Chairs', 'CHR-002', 'Furniture', 'pcs', 45, 10, 'Ergonomic office chairs with lumbar support'),
('Laptop - Dell XPS', 'LPT-003', 'Electronics', 'pcs', 12, 5, 'Dell XPS 15 inch laptop 16GB RAM'),
('A4 Paper Ream', 'PPR-004', 'Stationery', 'ream', 8, 20, '500 sheets per ream, 80gsm'),
('Safety Helmets', 'SFT-005', 'Safety Equipment', 'pcs', 30, 15, 'ANSI certified hard hats'),
('Hydraulic Oil', 'OIL-006', 'Lubricants', 'ltr', 150, 30, 'ISO 46 grade hydraulic oil'),
('Wooden Pallets', 'PLT-007', 'Storage', 'pcs', 5, 10, 'Standard Euro pallets 1200x800mm'),
('Copper Wire', 'CWR-008', 'Raw Materials', 'meter', 500, 100, '2.5mm single core copper wire');

-- Receipts
INSERT INTO receipts (product_id, supplier, quantity, unit_cost, status, created_by) VALUES
(1, 'Steel Corp Ltd', 100, 45.00, 'done', 1),
(2, 'Furniture World', 20, 150.00, 'done', 1),
(3, 'Tech Supplies Inc', 5, 899.00, 'done', 1),
(6, 'LubriMax Co', 50, 12.00, 'done', 2);

-- Deliveries
INSERT INTO deliveries (product_id, customer, quantity, unit_price, status, created_by) VALUES
(2, 'ABC Corporation', 10, 200.00, 'done', 1),
(1, 'BuildRight Co', 50, 55.00, 'done', 1),
(3, 'TechStart Ltd', 3, 1100.00, 'done', 2);

-- Transfers
INSERT INTO transfers (product_id, from_location, to_location, quantity, status, created_by) VALUES
(1, 'Main Warehouse', 'Production Floor', 30, 'done', 2),
(6, 'Main Warehouse', 'Production Floor', 20, 'done', 2);

-- Adjustments
INSERT INTO adjustments (product_id, previous_quantity, new_quantity, difference, reason, created_by) VALUES
(4, 10, 8, -2, 'Damaged during handling', 1),
(7, 8, 5, -3, 'Physical count mismatch', 2);

-- Activity Log
INSERT INTO activity_log (type, description, reference_id, user_id) VALUES
('receipt', '+100 Steel Rods received from Steel Corp Ltd', 1, 1),
('delivery', '-10 Office Chairs delivered to ABC Corporation', 1, 1),
('receipt', '+20 Office Chairs received from Furniture World', 2, 1),
('transfer', 'Transfer: 30 Steel Rods → Production Floor', 1, 2),
('adjustment', 'Stock adjustment: A4 Paper -2 (Damaged during handling)', 1, 1),
('delivery', '-50 Steel Rods delivered to BuildRight Co', 2, 1),
('receipt', '+5 Laptop - Dell XPS received from Tech Supplies Inc', 3, 1),
('transfer', 'Transfer: 20 Hydraulic Oil → Production Floor', 2, 2);
