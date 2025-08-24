const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const db = new sqlite3.Database(path.join(__dirname, '../electrical_marketplace.db'));

const initializeDatabase = () => {
  // Users table
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      firstName TEXT NOT NULL,
      lastName TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'consumer',
      companyName TEXT,
      licenseNumber TEXT,
      isVerified BOOLEAN DEFAULT 0,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Categories table
  db.run(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      parentId INTEGER,
      FOREIGN KEY (parentId) REFERENCES categories (id)
    )
  `);

  // Products table
  db.run(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      sku TEXT UNIQUE NOT NULL,
      categoryId INTEGER,
      sellerId INTEGER,
      basePrice DECIMAL(10,2) NOT NULL,
      electricianPrice DECIMAL(10,2),
      stockQuantity INTEGER DEFAULT 0,
      minQuantity INTEGER DEFAULT 1,
      specifications TEXT,
      imageUrl TEXT,
      isActive BOOLEAN DEFAULT 1,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (categoryId) REFERENCES categories (id),
      FOREIGN KEY (sellerId) REFERENCES users (id)
    )
  `);

  // Orders table
  db.run(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      status TEXT DEFAULT 'pending',
      totalAmount DECIMAL(10,2) NOT NULL,
      shippingAddress TEXT NOT NULL,
      billingAddress TEXT NOT NULL,
      paymentMethod TEXT,
      notes TEXT,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (userId) REFERENCES users (id)
    )
  `);

  // Order items table
  db.run(`
    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      orderId INTEGER NOT NULL,
      productId INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      price DECIMAL(10,2) NOT NULL,
      FOREIGN KEY (orderId) REFERENCES orders (id),
      FOREIGN KEY (productId) REFERENCES products (id)
    )
  `);

  // Cart table
  db.run(`
    CREATE TABLE IF NOT EXISTS cart (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      productId INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      FOREIGN KEY (userId) REFERENCES users (id),
      FOREIGN KEY (productId) REFERENCES products (id),
      UNIQUE(userId, productId)
    )
  `);

  // Insert default categories
  db.get("SELECT COUNT(*) as count FROM categories", (err, row) => {
    if (row.count === 0) {
      const categories = [
        { name: 'Wiring & Cable', description: 'Electrical wiring and cable products' },
        { name: 'Circuit Protection', description: 'Breakers, fuses, and protection devices' },
        { name: 'Outlets & Switches', description: 'Electrical outlets and switches' },
        { name: 'Lighting', description: 'Light fixtures and LED products' },
        { name: 'Tools & Equipment', description: 'Electrical tools and testing equipment' },
        { name: 'Industrial Components', description: 'Industrial electrical components' }
      ];

      categories.forEach(cat => {
        db.run("INSERT INTO categories (name, description) VALUES (?, ?)", [cat.name, cat.description]);
      });
    }
  });

  // Insert sample products
  db.get("SELECT COUNT(*) as count FROM products", (err, row) => {
    if (row.count === 0) {
      const products = [
        {
          name: '12 AWG THHN Wire - 100ft',
          description: 'High-quality THHN building wire, 600V rated',
          sku: 'WIRE-12-THHN-100',
          categoryId: 1,
          basePrice: 45.99,
          electricianPrice: 38.99,
          stockQuantity: 50,
          specifications: JSON.stringify({
            gauge: '12 AWG',
            insulation: 'THHN',
            voltage: '600V',
            length: '100 feet'
          })
        },
        {
          name: '20A Single Pole Circuit Breaker',
          description: 'Standard residential circuit breaker',
          sku: 'CB-20A-SP',
          categoryId: 2,
          basePrice: 12.99,
          electricianPrice: 9.99,
          stockQuantity: 100,
          specifications: JSON.stringify({
            amperage: '20A',
            poles: 'Single',
            type: 'Standard'
          })
        },
        {
          name: 'GFCI Outlet - 20A',
          description: 'Ground fault circuit interrupter outlet',
          sku: 'GFCI-20A-WHT',
          categoryId: 3,
          basePrice: 24.99,
          electricianPrice: 19.99,
          stockQuantity: 75,
          specifications: JSON.stringify({
            amperage: '20A',
            voltage: '125V',
            color: 'White',
            type: 'GFCI'
          })
        },
        {
          name: 'LED Recessed Light - 6 inch',
          description: 'Energy efficient LED downlight',
          sku: 'LED-REC-6IN',
          categoryId: 4,
          basePrice: 29.99,
          electricianPrice: 24.99,
          stockQuantity: 60,
          specifications: JSON.stringify({
            size: '6 inch',
            wattage: '15W',
            color_temp: '3000K',
            dimmable: true
          })
        },
        {
          name: 'Digital Multimeter',
          description: 'Professional grade digital multimeter',
          sku: 'DMM-PRO-600',
          categoryId: 5,
          basePrice: 89.99,
          electricianPrice: 74.99,
          stockQuantity: 25,
          specifications: JSON.stringify({
            voltage_range: '600V',
            current_range: '10A',
            resistance: '40MΩ',
            display: 'Digital LCD'
          })
        }
      ];

      products.forEach(product => {
        db.run(`
          INSERT INTO products (name, description, sku, categoryId, basePrice, electricianPrice, stockQuantity, specifications)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          product.name,
          product.description,
          product.sku,
          product.categoryId,
          product.basePrice,
          product.electricianPrice,
          product.stockQuantity,
          product.specifications
        ]);
      });
    }
  });
};

module.exports = { db, initializeDatabase };