const express = require('express');
const { db } = require('../database/init');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const router = express.Router();

// Configure multer for home plan uploads
const homePlanStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/home_plans/';
    // Ensure the directory exists
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir); 
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `${file.fieldname}-${uniqueSuffix}${path.extname(file.originalname)}`);
  }
});

const uploadHomePlan = multer({ 
  storage: homePlanStorage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB file size limit
  fileFilter: (req, file, cb) => {
    const filetypes = /jpeg|jpg|png|pdf/;
    const mimetype = filetypes.test(file.mimetype);
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());

    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error('Only image (jpeg, jpg, png) and PDF files are allowed for home plans!'));
  }
});

// Cart operations (no changes)
router.get('/cart', authenticateToken, (req, res) => {
  db.all(`
    SELECT c.*, p.name, p.sku, p.basePrice, p.electricianPrice, p.stockQuantity, p.imageUrl
    FROM cart c
    JOIN products p ON c.productId = p.id
    WHERE c.userId = ? AND p.isActive = 1
  `, [req.user.userId], (err, cartItems) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ message: 'Database error' });
    }
    const items = cartItems.map(item => ({
      ...item,
      price: req.user.role === 'electrician' && item.electricianPrice 
        ? item.electricianPrice 
        : item.basePrice
    }));

    res.json(items);
  });
});

router.post('/cart', authenticateToken, (req, res) => {
  const { productId, quantity = 1 } = req.body;
  const userId = req.user.userId;

  // Check if product exists and is active
  db.get('SELECT * FROM products WHERE id = ? AND isActive = 1', [productId], (err, product) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ message: 'Database error' });
    }
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    // Check if item already in cart
    db.get('SELECT * FROM cart WHERE userId = ? AND productId = ?', [userId, productId], (err, existingItem) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ message: 'Database error' });
      }
      if (existingItem) {
        // Update quantity
        const newQuantity = existingItem.quantity + quantity;
        db.run('UPDATE cart SET quantity = ? WHERE userId = ? AND productId = ?', 
          [newQuantity, userId, productId], function(err) {
          if (err) {
            console.error('Update error:', err);
            return res.status(500).json({ message: 'Failed to update cart' });
          }
          res.json({ message: 'Cart updated successfully' });
        });
      } else {
        // Add new item
        db.run('INSERT INTO cart (userId, productId, quantity) VALUES (?, ?, ?)', 
          [userId, productId, quantity], function(err) {
          if (err) {
            console.error('Insert error:', err);
            return res.status(500).json({ message: 'Failed to add to cart' });
          }
          res.json({ message: 'Added to cart successfully' });
        });
      }
    });
  });
});

router.put('/cart/:productId', authenticateToken, (req, res) => {
  const { productId } = req.params;
  const { quantity } = req.body;
  const userId = req.user.userId;

  if (quantity <= 0) {
    return res.status(400).json({ message: 'Quantity must be greater than 0' });
  }

  db.run('UPDATE cart SET quantity = ? WHERE userId = ? AND productId = ?', 
    [quantity, userId, productId], function(err) {
    if (err) {
      console.error('Update error:', err);
      return res.status(500).json({ message: 'Failed to update cart' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ message: 'Item not found in cart' });
    }
    res.json({ message: 'Cart updated successfully' });
  });
});

router.delete('/cart/:productId', authenticateToken, (req, res) => {
  const { productId } = req.params;
  const userId = req.user.userId;

  db.run('DELETE FROM cart WHERE userId = ? AND productId = ?', [userId, productId], function(err) {
    if (err) {
      console.error('Delete error:', err);
      return res.status(500).json({ message: 'Failed to remove from cart' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ message: 'Item not found in cart' });
    }
    res.json({ message: 'Removed from cart successfully' });
  });
});

// NEW: Get seller analytics
router.get('/seller/analytics', authenticateToken, authorizeRoles('seller', 'admin'), (req, res) => {
  const sellerId = req.user.userId;

  const query = `
    SELECT
      SUM(oi.quantity * oi.price) AS totalRevenue,
      COUNT(DISTINCT o.id) AS totalOrders,
      SUM(oi.quantity) AS totalProductsSold
    FROM orders o
    JOIN order_items oi ON o.id = oi.orderId
    JOIN products p ON oi.productId = p.id
    WHERE p.sellerId = ?;
  `;

  db.get(query, [sellerId], (err, result) => {
    if (err) {
      console.error('Database error fetching seller analytics:', err);
      return res.status(500).json({ message: 'Database error' });
    }
    const analytics = {
      totalRevenue: result.totalRevenue || 0,
      totalOrders: result.totalOrders || 0,
      totalProductsSold: result.totalProductsSold || 0,
    };

    res.json(analytics);
  });
});

// NEW: Upload Home Plan
router.post('/home-plan-upload', authenticateToken, uploadHomePlan.single('homePlan'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded.' });
    }

    const userId = req.user.userId;
    const filePath = req.file.path;
    const fileName = req.file.originalname;
    const documentType = 'home_plan';

    // Insert document record into user_documents table
    db.run(`
      INSERT INTO user_documents (userId, documentType, filePath, fileName)
      VALUES (?, ?, ?, ?)
    `, [userId, documentType, filePath, fileName], function(err) {
      if (err) {
        console.error('Database error inserting home plan:', err);
        // If DB insertion fails, try to delete the uploaded file
        fs.unlink(filePath, (unlinkErr) => {
          if (unlinkErr) console.error('Error deleting uploaded file after DB error:', unlinkErr);
        });
        return res.status(500).json({ message: 'Failed to save home plan details.' });
      }
      res.status(201).json({ 
        message: 'Home plan uploaded successfully!',
        documentId: this.lastID,
        filePath: filePath,
        fileName: fileName
      });
    });

  } catch (error) {
    console.error('Home plan upload error:', error);
    res.status(500).json({ message: error.message || 'Server error during file upload.' });
  }
});

// NEW: Get user's home plans
router.get('/home-plans', authenticateToken, (req, res) => {
  const userId = req.user.userId;
  db.all(`
    SELECT id, documentType, filePath, fileName, uploadDate
    FROM user_documents
    WHERE userId = ? AND documentType = 'home_plan'
    ORDER BY uploadDate DESC
  `, [userId], (err, documents) => {
    if (err) {
      console.error('Database error fetching home plans:', err);
      return res.status(500).json({ message: 'Database error' });
    }
    res.json(documents);
  });
});

// NEW: Delete a home plan
router.delete('/home-plans/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const userId = req.user.userId;

  try {
    // First, get the file path to delete the actual file
    const document = await new Promise((resolve, reject) => {
      db.get(`SELECT filePath FROM user_documents WHERE id = ? AND userId = ? AND documentType = 'home_plan'`, [id, userId], (err, row) => {
        if (err) reject(err);
        resolve(row);
      });
    });

    if (!document) {
      return res.status(404).json({ message: 'Home plan not found or you do not have permission to delete it.' });
    }

    // Delete the record from the database
    db.run(`DELETE FROM user_documents WHERE id = ? AND userId = ?`, [id, userId], function(err) {
      if (err) {
        console.error('Database error deleting home plan record:', err);
        return res.status(500).json({ message: 'Failed to delete home plan record.' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ message: 'Home plan record not found.' });
      }

      // Delete the actual file from the file system
      fs.unlink(document.filePath, (unlinkErr) => {
        if (unlinkErr) {
          console.error('Error deleting home plan file from disk:', unlinkErr);
          // Even if file deletion fails, we consider the DB record deleted
          return res.status(200).json({ message: 'Home plan record deleted, but file deletion failed on server.' });
        }
        res.json({ message: 'Home plan deleted successfully' });
      });
    });

  } catch (err) {
    console.error('Error during home plan deletion process:', err);
    res.status(500).json({ message: 'Server error during home plan deletion.' });
  }
});

// NEW: Save Electrical Drawing
router.post('/electrical-drawing', authenticateToken, (req, res) => {
  const { fileName, drawingData } = req.body; // drawingData is expected to be a JSON string
  const userId = req.user.userId;
  const documentType = 'electrical_drawing';

  if (!fileName || !drawingData) {
    return res.status(400).json({ message: 'File name and drawing data are required.' });
  }

  db.run(`
    INSERT INTO user_documents (userId, documentType, fileName, documentData)
    VALUES (?, ?, ?, ?)
  `, [userId, documentType, fileName, drawingData], function(err) {
    if (err) {
      console.error('Database error inserting electrical drawing:', err);
      return res.status(500).json({ message: 'Failed to save electrical drawing.' });
    }
    res.status(201).json({ 
      message: 'Electrical drawing saved successfully!',
      documentId: this.lastID,
      fileName: fileName
    });
  });
});

// NEW: Get User's Electrical Drawings
router.get('/electrical-drawings', authenticateToken, (req, res) => {
  const userId = req.user.userId;
  db.all(`
    SELECT id, fileName, documentData, uploadDate
    FROM user_documents
    WHERE userId = ? AND documentType = 'electrical_drawing'
    ORDER BY uploadDate DESC
  `, [userId], (err, drawings) => {
    if (err) {
      console.error('Database error fetching electrical drawings:', err);
      return res.status(500).json({ message: 'Database error' });
    }
    res.json(drawings);
  });
});

// NEW: Delete an Electrical Drawing
router.delete('/electrical-drawings/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const userId = req.user.userId;

  db.run(`DELETE FROM user_documents WHERE id = ? AND userId = ? AND documentType = 'electrical_drawing'`, [id, userId], function(err) {
    if (err) {
      console.error('Database error deleting electrical drawing:', err);
      return res.status(500).json({ message: 'Failed to delete electrical drawing.' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ message: 'Electrical drawing not found or you do not have permission to delete it.' });
    }
    res.json({ message: 'Electrical drawing deleted successfully' });
  });
});

module.exports = router;