const express = require('express');
const { db } = require('../database/init');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Helper function to enrich product specifications
const enrichProductSpecifications = async (products) => {
  if (!products || products.length === 0) return products;

  // Fetch all measurement units once
  const units = await new Promise((resolve, reject) => {
    db.all("SELECT id, name, displayUnit FROM measurement_units", (err, rows) => {
      if (err) reject(err);
      resolve(new Map(rows.map(row => [row.id, row])));
    });
  });

  return products.map(product => {
    let parsedSpecs = [];
    try {
      parsedSpecs = product.specifications ? JSON.parse(product.specifications) : [];
    } catch (e) {
      console.error('Error parsing specifications JSON:', e);
      parsedSpecs = [];
    }

    const enrichedSpecs = parsedSpecs.map(spec => {
      const unitInfo = units.get(spec.measurementUnitId);
      return {
        ...spec,
        key: unitInfo ? unitInfo.name : 'Unknown',
        displayUnit: unitInfo ? unitInfo.displayUnit : ''
      };
    });

    return {
      ...product,
      specifications: enrichedSpecs
    };
  });
};

// Get categories (MUST be before /:id)
router.get('/categories/all', (req, res) => {
  db.all("SELECT * FROM categories ORDER BY name", (err, categories) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ message: 'Database error' });
    }
    res.json(categories);
  });
});

// Get all measurement units (MUST be before /:id)
router.get('/measurement-units', (req, res) => {
  db.all("SELECT id, name, displayUnit FROM measurement_units ORDER BY name", (err, units) => {
    if (err) {
      console.error('Database error fetching measurement units:', err);
      return res.status(500).json({ message: 'Database error' });
    }
    res.json(units);
  });
});

// Get all brands
router.get('/brands/all', (req, res) => {
  db.all("SELECT * FROM brands ORDER BY name", (err, brands) => {
    if (err) {
      console.error('Database error fetching brands:', err);
      return res.status(500).json({ message: 'Database error' });
    }
    res.json(brands);
  });
});

// NEW: Get all colors
router.get('/colors/all', (req, res) => {
  db.all("SELECT id, name, hexCode FROM colors ORDER BY name", (err, colors) => {
    if (err) {
      console.error('Database error fetching colors:', err);
      return res.status(500).json({ message: 'Database error' });
    }
    res.json(colors);
  });
});

// Get all products with pagination and filtering
router.get('/', async (req, res) => {
  const { page = 1, limit = 20, category, search, minPrice, maxPrice, brand, color, sellerId } = req.query; // Added sellerId filter
  const offset = (page - 1) * limit;

  let query = `
    SELECT p.*, c.name as categoryName, b.name as brandName, co.name as colorName, co.hexCode as colorHexCode -- Added colorName, colorHexCode
    FROM products p
    LEFT JOIN categories c ON p.categoryId = c.id
    LEFT JOIN brands b ON p.brandId = b.id
    LEFT JOIN colors co ON p.colorId = co.id -- Join colors table
    WHERE p.isActive = 1
  `;
  let params = [];

  if (category) {
    query += ` AND p.categoryId = ?`;
    params.push(category);
  }

  if (search) {
    query += ` AND (p.name LIKE ? OR p.description LIKE ? OR p.sku LIKE ?)`;
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  if (minPrice) {
    query += ` AND p.basePrice >= ?`;
    params.push(minPrice);
  }

  if (maxPrice) {
    query += ` AND p.basePrice <= ?`;
    params.push(maxPrice);
  }

  if (brand) {
    query += ` AND p.brandId = ?`;
    params.push(brand);
  }

  if (color) { // NEW: Filter by color
    query += ` AND p.colorId = ?`;
    params.push(color);
  }

  if (sellerId) { // NEW: Filter by sellerId
    query += ` AND p.sellerId = ?`;
    params.push(sellerId);
  }

  query += ` ORDER BY p.createdAt DESC LIMIT ? OFFSET ?`;
  params.push(parseInt(limit), parseInt(offset));

  db.all(query, params, async (err, products) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ message: 'Database error' });
    }

    // Enrich specifications
    const enrichedProducts = await enrichProductSpecifications(products);

    // Get total count for pagination
    let countQuery = `SELECT COUNT(*) as total FROM products p WHERE p.isActive = 1`;
    let countParams = [];

    if (category) {
      countQuery += ` AND p.categoryId = ?`;
      countParams.push(category);
    }

    if (search) {
      countQuery += ` AND (p.name LIKE ? OR p.description LIKE ? OR p.sku LIKE ?)`;
      countParams.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    if (minPrice) {
      countQuery += ` AND p.basePrice >= ?`;
      countParams.push(minPrice);
    }

    if (maxPrice) {
      countQuery += ` AND p.basePrice <= ?`;
      countParams.push(maxPrice);
    }

    if (brand) {
      countQuery += ` AND p.brandId = ?`;
      countParams.push(brand);
    }

    if (color) { // NEW: Filter by color for count
      countQuery += ` AND p.colorId = ?`;
      countParams.push(color);
    }

    if (sellerId) { // NEW: Filter by sellerId for count
      countQuery += ` AND p.sellerId = ?`;
      countParams.push(sellerId);
    }

    db.get(countQuery, countParams, (err, result) => {
      if (err) {
        console.error('Count error:', err);
        return res.status(500).json({ message: 'Database error' });
      }

      res.json({
        products: enrichedProducts,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(result.total / limit),
          totalItems: result.total,
          limit: parseInt(limit)
        }
      });
    });
  });
});

// Get single product (dynamic route, comes after static routes)
router.get('/:id', async (req, res) => {
  const { id } = req.params;

  db.get(`
    SELECT p.*, c.name as categoryName, b.name as brandName, co.name as colorName, co.hexCode as colorHexCode, u.firstName, u.lastName, u.companyName
    FROM products p
    LEFT JOIN categories c ON p.categoryId = c.id
    LEFT JOIN brands b ON p.brandId = b.id
    LEFT JOIN colors co ON p.colorId = co.id -- Join colors table
    LEFT JOIN users u ON p.sellerId = u.id
    WHERE p.id = ?
  `, [id], async (err, product) => { // Removed p.isActive = 1 to allow sellers/admins to view inactive products
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ message: 'Database error' });
    }
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Enrich specifications for a single product
    const [enrichedProduct] = await enrichProductSpecifications([product]);

    res.json(enrichedProduct);
  });
});

// Create product (sellers and admins can create products, attributed to their userId)
router.post('/', authenticateToken, authorizeRoles('seller', 'admin'), (req, res) => {
  const {
    name,
    description,
    sku,
    categoryId,
    brandId,
    colorId, // NEW: Accept colorId
    basePrice,
    electricianPrice,
    stockQuantity,
    minQuantity, // Added minQuantity
    specifications, // Now an array of { measurementUnitId, value }
    imageUrl,
    isActive // Added isActive
  } = req.body;

  // Assign the product to the user who created it (whether seller or admin)
  const sellerId = req.user.userId;

  // Validate specifications format (optional, but good practice)
  if (!Array.isArray(specifications) || !specifications.every(s => typeof s.measurementUnitId === 'number' && typeof s.value === 'string')) {
    return res.status(400).json({ message: 'Specifications must be an array of { measurementUnitId: number, value: string } objects.' });
  }

  db.run(`
    INSERT INTO products
    (name, description, sku, categoryId, sellerId, brandId, colorId, basePrice, electricianPrice, stockQuantity, minQuantity, specifications, imageUrl, isActive)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    name,
    description,
    sku,
    categoryId,
    sellerId, // Use the creator's userId as sellerId
    brandId || null,
    colorId || null, // NEW: Insert colorId, allow null
    basePrice,
    electricianPrice || null,
    stockQuantity || 0,
    minQuantity || 1, // Default minQuantity to 1
    JSON.stringify(specifications || []), // Store as JSON string
    imageUrl || null,
    isActive === undefined ? 1 : isActive // Default isActive to 1
  ], function(err) {
    if (err) {
      console.error('Insert error:', err);
      if (err.code === 'SQLITE_CONSTRAINT') {
        return res.status(400).json({ message: 'SKU already exists' });
      }
      return res.status(500).json({ message: 'Failed to create product' });
    }

    res.status(201).json({
      message: 'Product created successfully',
      productId: this.lastID,
      sellerIdAssigned: sellerId // Confirm the assigned sellerId
    });
  });
});

// NEW: Update product (sellers can update their own products, admins can update any)
router.put('/:id', authenticateToken, authorizeRoles('seller', 'admin'), async (req, res) => {
  const { id } = req.params;
  const {
    name,
    description,
    sku,
    categoryId,
    brandId,
    colorId,
    basePrice,
    electricianPrice,
    stockQuantity,
    minQuantity,
    specifications,
    imageUrl,
    isActive
  } = req.body;
  const userId = req.user.userId;
  const userRole = req.user.role;

  // Validate input
  if (!name || !sku || !basePrice || !categoryId || stockQuantity === undefined) {
    return res.status(400).json({ message: 'Missing required product fields.' });
  }
  if (!Array.isArray(specifications) || !specifications.every(s => typeof s.measurementUnitId === 'number' && typeof s.value === 'string')) {
    return res.status(400).json({ message: 'Specifications must be an array of { measurementUnitId: number, value: string } objects.' });
  }

  try {
    // Fetch the product to check ownership for sellers
    const product = await new Promise((resolve, reject) => {
      db.get('SELECT sellerId FROM products WHERE id = ?', [id], (err, row) => {
        if (err) reject(err);
        resolve(row);
      });
    });

    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    // Authorization check: Seller can only update their own products
    if (userRole === 'seller' && product.sellerId !== userId) {
      return res.status(403).json({ message: 'Forbidden: You can only edit your own products.' });
    }

    db.run(`
      UPDATE products SET
        name = ?,
        description = ?,
        sku = ?,
        categoryId = ?,
        brandId = ?,
        colorId = ?,
        basePrice = ?,
        electricianPrice = ?,
        stockQuantity = ?,
        minQuantity = ?,
        specifications = ?,
        imageUrl = ?,
        isActive = ?
      WHERE id = ?
    `, [
      name,
      description,
      sku,
      categoryId,
      brandId || null,
      colorId || null,
      basePrice,
      electricianPrice || null,
      stockQuantity,
      minQuantity || 1,
      JSON.stringify(specifications || []),
      imageUrl || null,
      isActive,
      id
    ], function(err) {
      if (err) {
        console.error('Update error:', err);
        if (err.code === 'SQLITE_CONSTRAINT') {
          return res.status(400).json({ message: 'SKU already exists for another product.' });
        }
        return res.status(500).json({ message: 'Failed to update product.' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ message: 'Product not found or no changes made.' });
      }
      res.json({ message: 'Product updated successfully' });
    });

  } catch (err) {
    console.error('Error during product update process:', err);
    res.status(500).json({ message: 'Server error during product update.' });
  }
});

// NEW: Delete product (Admin or Seller only, seller can only delete their own)
router.delete('/:id', authenticateToken, authorizeRoles('seller', 'admin'), async (req, res) => {
  const { id } = req.params;
  const userId = req.user.userId;
  const userRole = req.user.role;

  try {
    // Fetch the product to check ownership for sellers
    const product = await new Promise((resolve, reject) => {
      db.get('SELECT sellerId FROM products WHERE id = ?', [id], (err, row) => {
        if (err) reject(err);
        resolve(row);
      });
    });

    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    // Authorization check: Seller can only delete their own products
    if (userRole === 'seller' && product.sellerId !== userId) {
      return res.status(403).json({ message: 'Forbidden: You can only delete your own products.' });
    }

    db.run('DELETE FROM products WHERE id = ?', [id], function(err) {
      if (err) {
        console.error('Delete error:', err);
        return res.status(500).json({ message: 'Failed to delete product.' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ message: 'Product not found.' });
      }
      res.json({ message: 'Product deleted successfully' });
    });

  } catch (err) {
    console.error('Error during product deletion process:', err);
    res.status(500).json({ message: 'Server error during product deletion.' });
  }
});


module.exports = router;