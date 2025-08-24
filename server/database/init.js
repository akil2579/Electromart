const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, '..', 'electrical_marketplace.db');
const db = new sqlite3.Database(dbPath);

const initializeDatabase = () => {
  console.log('Initializing database...');

  db.serialize(() => {
    // Enable foreign keys
    db.run('PRAGMA foreign_keys = ON');

    // Create tables (order matters for foreign keys, but serialize handles this for DDL)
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
        isVerified INTEGER DEFAULT 0,
        licenseDocumentPath TEXT,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE, -- Added UNIQUE constraint
        description TEXT,
        parentId INTEGER,
        FOREIGN KEY (parentId) REFERENCES categories (id) ON DELETE CASCADE -- Changed to CASCADE for parent-child categories
      )
    `);

    // Brands table
    db.run(`
      CREATE TABLE IF NOT EXISTS brands (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Colors table
    db.run(`
      CREATE TABLE IF NOT EXISTS colors (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        hexCode TEXT NOT NULL, -- e.g., #FF0000 for Red
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Measurement Units table
    db.run(`
      CREATE TABLE IF NOT EXISTS measurement_units (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        displayUnit TEXT NOT NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // MODIFIED: Products table to include brandId, colorId, and ON DELETE SET NULL for categoryId
    db.run(`
      CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        description TEXT,
        sku TEXT UNIQUE NOT NULL,
        categoryId INTEGER,
        sellerId INTEGER,
        brandId INTEGER,
        colorId INTEGER,
        basePrice REAL NOT NULL,
        electricianPrice REAL,
        stockQuantity INTEGER DEFAULT 0,
        minQuantity INTEGER DEFAULT 1,
        specifications TEXT, -- Storing JSON string of [{ measurementUnitId, value }]
        imageUrl TEXT,
        isActive INTEGER DEFAULT 1,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (categoryId) REFERENCES categories (id) ON DELETE SET NULL, -- MODIFIED: ON DELETE SET NULL
        FOREIGN KEY (sellerId) REFERENCES users (id),
        FOREIGN KEY (brandId) REFERENCES brands (id) ON DELETE SET NULL,
        FOREIGN KEY (colorId) REFERENCES colors (id) ON DELETE SET NULL
      )
    `);

    // MODIFIED: Orders table to include deliveryLatitude and deliveryLongitude
    db.run(`
      CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        userId INTEGER NOT NULL,
        status TEXT DEFAULT 'pending',
        totalAmount REAL NOT NULL,
        shippingAddress TEXT NOT NULL,
        billingAddress TEXT NOT NULL,
        paymentMethod TEXT,
        notes TEXT,
        deliveryLatitude REAL,
        deliveryLongitude REAL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (userId) REFERENCES users (id)
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS order_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        orderId INTEGER NOT NULL,
        productId INTEGER NOT NULL,
        quantity INTEGER NOT NULL,
        price REAL NOT NULL,
        FOREIGN KEY (orderId) REFERENCES orders (id) ON DELETE CASCADE,
        FOREIGN KEY (productId) REFERENCES products (id)
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS cart (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        userId INTEGER NOT NULL,
        productId INTEGER NOT NULL,
        quantity INTEGER NOT NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (userId) REFERENCES users (id) ON DELETE CASCADE,
        FOREIGN KEY (productId) REFERENCES products (id) ON DELETE CASCADE,
        UNIQUE(userId, productId)
      )
    `);

    // MODIFIED: user_documents table to include documentData for JSON content
    db.run(`
      CREATE TABLE IF NOT EXISTS user_documents (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        userId INTEGER NOT NULL,
        documentType TEXT NOT NULL, -- e.g., 'home_plan', 'license', 'electrical_drawing'
        filePath TEXT, -- Used for actual file paths (e.g., uploaded images)
        fileName TEXT NOT NULL,
        documentData TEXT, -- NEW: Used for JSON data (e.g., drawing data)
        uploadDate DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (userId) REFERENCES users (id) ON DELETE CASCADE
      )
    `, () => {
      // After all tables are created, start inserting data sequentially
      insertDefaultDataSequentially();
    });
  });
};

const insertDefaultDataSequentially = () => {
  // Step 1: Insert Categories
  db.get("SELECT COUNT(*) as count FROM categories", (err, row) => {
    if (err) { console.error('Error checking categories:', err); return; }
    if (row.count === 0) {
      console.log('Inserting default categories...');
      const categories = [
        { name: 'Wiring & Cable', description: 'Electrical wiring and cable products' },
        { name: 'Circuit Protection', description: 'Breakers, fuses, and protection devices' },
        { name: 'Outlets & Switches', description: 'Electrical outlets and switches' },
        { name: 'Lighting', description: 'Light fixtures and LED products' },
        { name: 'Tools & Equipment', description: 'Electrical tools and testing equipment' },
        { name: 'Industrial Components', description: 'Industrial electrical components' }
      ];

      const stmt = db.prepare("INSERT INTO categories (name, description) VALUES (?, ?)");
      let categoriesInserted = 0;
      categories.forEach(cat => {
        stmt.run(cat.name, cat.description, function(err) {
          if (err) console.error('Error inserting category:', err);
          categoriesInserted++;
          if (categoriesInserted === categories.length) {
            stmt.finalize(() => {
              insertBrandsSequentially(); // Proceed to insert brands
            });
          }
        });
      });
    } else {
      insertBrandsSequentially(); // If categories already exist, proceed
    }
  });
};

const insertBrandsSequentially = () => {
  // Step 2: Insert Brands
  db.get("SELECT COUNT(*) as count FROM brands", (err, row) => {
    if (err) { console.error('Error checking brands:', err); return; }
    if (row.count === 0) {
      console.log('Inserting default brands...');
      const brands = [
        { name: 'Siemens' },
        { name: 'Schneider Electric' },
        { name: 'Legrand' },
        { name: 'Philips' },
        { name: 'Fluke' },
        { name: 'Eaton' },
        { name: 'ABB' },
        { name: 'Generic' } // For products without a specific brand
      ];

      const stmt = db.prepare("INSERT INTO brands (name) VALUES (?)");
      let brandsInserted = 0;
      brands.forEach(brand => {
        stmt.run(brand.name, function(err) {
          if (err) console.error('Error inserting brand:', err);
          brandsInserted++;
          if (brandsInserted === brands.length) {
            stmt.finalize(() => {
              insertColorsSequentially(); // Proceed to insert colors
            });
          }
        });
      });
    } else {
      insertColorsSequentially(); // If brands already exist, proceed
    }
  });
};

const insertColorsSequentially = () => {
  // Step 3: Insert Colors
  db.get("SELECT COUNT(*) as count FROM colors", (err, row) => {
    if (err) { console.error('Error checking colors:', err); return; }
    if (row.count === 0) {
      console.log('Inserting default colors...');
      const colors = [
        { name: 'Black', hexCode: '#000000' },
        { name: 'White', hexCode: '#FFFFFF' },
        { name: 'Red', hexCode: '#FF0000' },
        { name: 'Blue', hexCode: '#0000FF' },
        { name: 'Green', hexCode: '#008000' },
        { name: 'Yellow', hexCode: '#FFFF00' },
        { name: 'Grey', hexCode: '#808080' }
      ];

      const stmt = db.prepare("INSERT INTO colors (name, hexCode) VALUES (?, ?)");
      let colorsInserted = 0;
      colors.forEach(color => {
        stmt.run(color.name, color.hexCode, function(err) {
          if (err) console.error('Error inserting color:', err);
          colorsInserted++;
          if (colorsInserted === colors.length) {
            stmt.finalize(() => {
              insertMeasurementUnitsSequentially(); // Proceed to insert measurement units
            });
          }
        });
      });
    } else {
      insertMeasurementUnitsSequentially(); // If colors already exist, proceed
    }
  });
};

const insertMeasurementUnitsSequentially = () => {
  // Step 4: Insert Measurement Units
  db.get("SELECT COUNT(*) as count FROM measurement_units", (err, row) => {
    if (err) { console.error('Error checking measurement units:', err); return; }
    if (row.count === 0) {
      console.log('Inserting default measurement units...');
      const units = [
        { name: 'Gauge', displayUnit: 'AWG' },
        { name: 'Voltage', displayUnit: 'V' },
        { name: 'Length', displayUnit: 'ft' },
        { name: 'Amperage', displayUnit: 'A' },
        { name: 'Wattage', displayUnit: 'W' },
        { name: 'Resistance', displayUnit: '\u03a9' },
        { name: 'Size', displayUnit: 'inch' },
        { name: 'Color Temperature', displayUnit: 'K' },
        { name: 'Lumens', displayUnit: 'lm' },
        { name: 'Poles', displayUnit: '' }, // No specific unit, just a value
        { name: 'Type', displayUnit: '' },
        { name: 'Brand', displayUnit: '' },
        { name: 'Dimmable', displayUnit: '' },
        { name: 'Auto Range', displayUnit: '' },
        { name: 'Quantity', displayUnit: 'pcs' },
        { name: 'Sizes', displayUnit: '' },
        { name: 'Wire Gauge', displayUnit: 'AWG' },
        { name: 'Colors', displayUnit: '' }
      ];

      const stmt = db.prepare("INSERT INTO measurement_units (name, displayUnit) VALUES (?, ?)");
      let unitsInserted = 0;
      units.forEach(unit => {
        stmt.run(unit.name, unit.displayUnit, function(err) {
          if (err) console.error('Error inserting measurement unit:', err);
          unitsInserted++;
          if (unitsInserted === units.length) {
            stmt.finalize(() => {
              insertUsersSequentially(); // Proceed to insert users
            });
          }
        });
      });
    } else {
      insertUsersSequentially(); // If units already exist, proceed
    }
  });
};

const insertUsersSequentially = () => {
  // Step 5: Insert Users
  db.get("SELECT COUNT(*) as count FROM users", async (err, row) => {
    if (err) { console.error('Error checking users:', err); return; }
    if (row.count === 0) {
      console.log('Creating demo users...');
      const hashedPassword = await bcrypt.hash('password123', 10);
      
      const users = [
        {
          email: 'admin@electromart.com',
          password: hashedPassword,
          firstName: 'Admin',
          lastName: 'User',
          role: 'admin',
          isVerified: 1 // Admin is always verified
        },
        {
          email: 'seller@electromart.com',
          password: hashedPassword,
          firstName: 'Seller',
          lastName: 'Demo',
          role: 'seller',
          companyName: 'ElectroSupply Co.',
          isVerified: 1 // Seller is also considered verified for now
        },
        {
          email: 'electrician@electromart.com',
          password: hashedPassword,
          firstName: 'Mike',
          lastName: 'Johnson',
          role: 'electrician',
          companyName: 'Johnson Electric',
          licenseNumber: 'EL12345',
          isVerified: 0, // Changed to 0 for demo verification flow
          licenseDocumentPath: null // Placeholder, in real app this would be uploaded
        },
        {
          email: 'consumer@electromart.com',
          password: hashedPassword,
          firstName: 'John',
          lastName: 'Smith',
          role: 'consumer',
          isVerified: 1 // Consumers are always verified
        }
      ];

      const stmt = db.prepare(`
        INSERT INTO users (email, password, firstName, lastName, role, companyName, licenseNumber, isVerified, licenseDocumentPath)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      let usersInserted = 0;
      users.forEach(user => {
        stmt.run(
          user.email,
          user.password,
          user.firstName,
          user.lastName,
          user.role,
          user.companyName || null,
          user.licenseNumber || null,
          user.isVerified || 0,
          user.licenseDocumentPath || null,
          function(err) {
            if (err) console.error('Error inserting user:', err);
            usersInserted++;
            if (usersInserted === users.length) {
              stmt.finalize(() => {
                insertProductsSequentially(); // Proceed to insert products after all users are done
              });
            }
          }
        );
      });
    } else {
      insertProductsSequentially(); // If users already exist, proceed to insert products
    }
  });
};

const insertProductsSequentially = () => {
  // Step 6: Insert Products
  db.get("SELECT COUNT(*) as count FROM products", (err, row) => {
    if (err) { console.error('Error checking products:', err); return; }
    if (row.count === 0) {
      console.log('Inserting sample products...');
      // Fetch sellerId after users are guaranteed to be inserted
      db.get("SELECT id FROM users WHERE email = 'seller@electromart.com' LIMIT 1", (err, seller) => {
        const sellerId = seller ? seller.id : null;

        // Fetch brand IDs
        db.all("SELECT id, name FROM brands", (err, brands) => {
          if (err) { console.error('Error fetching brands for products:', err); return; }
          const brandMap = new Map(brands.map(b => [b.name, b.id]));

          // Fetch color IDs
          db.all("SELECT id, name FROM colors", (err, colors) => {
            if (err) { console.error('Error fetching colors for products:', err); return; }
            const colorMap = new Map(colors.map(c => [c.name, c.id]));

            // Fetch category IDs
            db.all("SELECT id, name FROM categories", (err, categories) => { // Fetch categories
              if (err) { console.error('Error fetching categories for products:', err); return; }
              const categoryMap = new Map(categories.map(cat => [cat.name, cat.id]));

              // Fetch measurement unit IDs
              db.all("SELECT id, name, displayUnit FROM measurement_units", (err, units) => {
                if (err) { console.error('Error fetching measurement units for products:', err); return; }
                const unitMap = new Map(units.map(u => [u.name, u.id]));

                const getSpec = (keyName, value) => {
                  const unitId = unitMap.get(keyName);
                  return unitId ? { measurementUnitId: unitId, value: String(value) } : null;
                };

                const products = [
                  {
                    name: '12 AWG THHN Wire - 100ft',
                    description: 'High-quality THHN building wire, 600V rated. Perfect for residential and commercial applications.',
                    sku: 'WIRE-12-THHN-100',
                    categoryId: categoryMap.get('Wiring & Cable'), // Use category ID
                    sellerId: sellerId,
                    brandId: brandMap.get('Legrand'),
                    colorId: colorMap.get('Black'),
                    basePrice: 45.99,
                    electricianPrice: 38.99,
                    stockQuantity: 50,
                    minQuantity: 1,
                    specs: [
                      getSpec('Gauge', '12'),
                      getSpec('Voltage', '600'),
                      getSpec('Length', '100'),
                      getSpec('Colors', 'Black')
                    ].filter(Boolean),
                    imageUrl: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&h=300&fit=crop&q=80',
                    isActive: 1
                  },
                  {
                    name: '20A Single Pole Circuit Breaker',
                    description: 'Standard residential circuit breaker, UL listed for safety and reliability.',
                    sku: 'CB-20A-SP',
                    categoryId: categoryMap.get('Circuit Protection'), // Use category ID
                    sellerId: sellerId,
                    brandId: brandMap.get('Siemens'),
                    colorId: colorMap.get('Black'),
                    basePrice: 12.99,
                    electricianPrice: 9.99,
                    stockQuantity: 100,
                    minQuantity: 1,
                    specs: [
                      getSpec('Amperage', '20'),
                      getSpec('Poles', 'Single'),
                      getSpec('Type', 'Standard'),
                      getSpec('Brand', 'Square D')
                    ].filter(Boolean),
                    imageUrl: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=400&h=300&fit=crop&q=80',
                    isActive: 1
                  },
                  {
                    name: 'GFCI Outlet - 20A White',
                    description: 'Ground fault circuit interrupter outlet for bathroom and kitchen safety.',
                    sku: 'GFCI-20A-WHT',
                    categoryId: categoryMap.get('Outlets & Switches'), // Use category ID
                    sellerId: sellerId,
                    brandId: brandMap.get('Legrand'),
                    colorId: colorMap.get('White'),
                    basePrice: 24.99,
                    electricianPrice: 19.99,
                    stockQuantity: 75,
                    minQuantity: 1,
                    specs: [
                      getSpec('Amperage', '20'),
                      getSpec('Voltage', '125'),
                      getSpec('Colors', 'White'),
                      getSpec('Type', 'GFCI'),
                      getSpec('Test Reset', 'Yes')
                    ].filter(Boolean),
                    imageUrl: 'https://images.unsplash.com/photo-1545558014-8692077e9b5c?w=400&h=300&fit=crop&q=80',
                    isActive: 1
                  },
                  {
                    name: 'LED Recessed Light - 6 inch',
                    description: 'Energy efficient LED downlight with warm white color temperature.',
                    sku: 'LED-REC-6IN',
                    categoryId: categoryMap.get('Lighting'), // Use category ID
                    sellerId: sellerId,
                    brandId: brandMap.get('Philips'),
                    colorId: colorMap.get('White'),
                    basePrice: 29.99,
                    electricianPrice: 24.99,
                    stockQuantity: 60,
                    minQuantity: 1,
                    specs: [
                      getSpec('Size', '6'),
                      getSpec('Wattage', '15'),
                      getSpec('Color Temperature', '3000'),
                      getSpec('Dimmable', 'Yes'),
                      getSpec('Lumens', '1200')
                    ].filter(Boolean),
                    imageUrl: 'https://images.unsplash.com/photo-1524484485831-a92ffc0de03f?w=400&h=300&fit=crop&q=80',
                    isActive: 1
                  },
                  {
                    name: 'Digital Multimeter Pro',
                    description: 'Professional grade digital multimeter with auto-ranging and data logging.',
                    sku: 'DMM-PRO-600',
                    categoryId: categoryMap.get('Tools & Equipment'), // Use category ID
                    sellerId: sellerId,
                    brandId: brandMap.get('Fluke'),
                    colorId: colorMap.get('Black'),
                    basePrice: 89.99,
                    electricianPrice: 74.99,
                    stockQuantity: 25,
                    minQuantity: 1,
                    specs: [
                      getSpec('Voltage', '600'),
                      getSpec('Amperage', '10'),
                      getSpec('Resistance', '40'),
                      getSpec('Display', 'Digital LCD'),
                      getSpec('Auto Range', 'Yes')
                    ].filter(Boolean),
                    imageUrl: 'https://images.unsplash.com/photo-1530124566582-a618bc2615dc?w=400&h=300&fit=crop&q=80',
                    isActive: 1
                  },
                  {
                    name: 'Electrical Wire Nuts - Assorted',
                    description: 'Assorted pack of wire nuts for various wire gauges and connections.',
                    sku: 'NUTS-ASSORT-100',
                    categoryId: categoryMap.get('Wiring & Cable'), // Use category ID
                    sellerId: sellerId,
                    brandId: brandMap.get('Generic'),
                    colorId: null,
                    basePrice: 8.99,
                    electricianPrice: 6.99,
                    stockQuantity: 200,
                    minQuantity: 1,
                    specs: [
                      getSpec('Quantity', '100'),
                      getSpec('Sizes', 'Assorted'),
                      getSpec('Wire Gauge', '12-18'),
                      getSpec('Colors', 'Red, Blue, Yellow, Orange')
                    ].filter(Boolean),
                    imageUrl: 'https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?w=400&h=300&fit=crop&q=80',
                    isActive: 1
                  }
                ];

                const stmt = db.prepare(`
                  INSERT INTO products (name, description, sku, categoryId, sellerId, brandId, colorId, basePrice, electricianPrice, stockQuantity, minQuantity, specifications, imageUrl, isActive)
                  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                `);
                products.forEach(product => {
                  stmt.run(
                    product.name,
                    product.description,
                    product.sku,
                    product.categoryId,
                    product.sellerId,
                    product.brandId,
                    product.colorId,
                    product.basePrice,
                    product.electricianPrice,
                    product.stockQuantity,
                    product.minQuantity,
                    JSON.stringify(product.specs),
                    product.imageUrl,
                    product.isActive
                  );
                });
                stmt.finalize();
              });
            });
          });
        });
      });
    }
  });
};

module.exports = { db, initializeDatabase };