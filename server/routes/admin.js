const express = require('express');
const { db } = require('../database/init');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit'); // Import PDFDocument

const router = express.Router();

// Helper function to fetch order details with items for PDF generation (re-used from orders.js)
const fetchOrderDetailsForPdf = (orderId) => {
  return new Promise((resolve, reject) => {
    db.get(`
      SELECT o.*, u.firstName, u.lastName, u.email, u.role as userRole
      FROM orders o
      JOIN users u ON o.userId = u.id
      WHERE o.id = ?
    `, [orderId], (err, order) => {
      if (err) {
        return reject(err);
      }
      if (!order) {
        return resolve(null);
      }

      db.all(`
        SELECT oi.*, p.name, p.sku, p.imageUrl, p.sellerId, s.firstName as sellerFirstName, s.lastName as sellerLastName, s.companyName as sellerCompanyName
        FROM order_items oi
        JOIN products p ON oi.productId = p.id
        LEFT JOIN users s ON p.sellerId = s.id
        WHERE oi.orderId = ?
      `, [orderId], (err, items) => {
        if (err) {
          return reject(err);
        }
        resolve({
          ...order,
          items
        });
      });
    });
  });
};

// Helper function to generate PDF (re-used from orders.js, slightly adapted for admin view)
const generateOrderPdf = (res, order, title) => {
  const doc = new PDFDocument({ margin: 50 });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${title.replace(/ /g, '_')}_${order.id}.pdf"`);

  doc.pipe(res);

  doc.fontSize(24).text(title, { align: 'center' });
  doc.fontSize(12).text(`Date: ${new Date(order.createdAt).toLocaleDateString()}`, { align: 'center' });
  doc.moveDown();

  doc.fontSize(16).text(`Order #${order.id}`, { underline: true });
  doc.moveDown(0.5);

  doc.fontSize(12).text(`Status: ${order.status.charAt(0).toUpperCase() + order.status.slice(1)}`);
  doc.text(`Total Amount: $${order.totalAmount.toFixed(2)}`);
  doc.text(`Payment Method: ${order.paymentMethod}`);
  doc.moveDown();

  doc.fontSize(14).text('Customer Information:', { underline: true });
  doc.moveDown(0.5);
  doc.fontSize(12).text(`Name: ${order.firstName} ${order.lastName}`);
  doc.text(`Email: ${order.email}`);
  doc.text(`Role: ${order.userRole}`);
  doc.moveDown();

  doc.fontSize(14).text('Shipping Address:', { underline: true });
  doc.moveDown(0.5);
  doc.fontSize(12).text(order.shippingAddress);
  if (order.deliveryLatitude && order.deliveryLongitude) {
    doc.fontSize(10).text(`Coordinates: Lat ${order.deliveryLatitude.toFixed(4)}, Lng ${order.deliveryLongitude.toFixed(4)}`);
  }
  doc.moveDown();

  doc.fontSize(14).text('Billing Address:', { underline: true });
  doc.moveDown(0.5);
  doc.fontSize(12).text(order.billingAddress);
  doc.moveDown();

  if (order.notes) {
    doc.fontSize(14).text('Notes:', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(12).text(order.notes);
    doc.moveDown();
  }

  doc.fontSize(14).text('Order Items:', { underline: true });
  doc.moveDown(0.5);

  const tableLeftMargin = 50;
  const tableRightMargin = doc.page.width - 50;
  const usableWidth = tableRightMargin - tableLeftMargin;

  const col1Width = 180; // Product Name
  const col2Width = 80;  // SKU
  const col3Width = 40;  // Qty
  const col4Width = 80;  // Price
  const col5Width = 80;  // Total
  
  const totalFixedColWidths = col1Width + col2Width + col3Width + col4Width + col5Width;
  const spacing = (usableWidth - totalFixedColWidths) / 4;

  const colX = [
    tableLeftMargin,
    tableLeftMargin + col1Width + spacing,
    tableLeftMargin + col1Width + spacing + col2Width + spacing,
    tableLeftMargin + col1Width + spacing + col2Width + spacing + col3Width + spacing,
    tableLeftMargin + col1Width + spacing + col2Width + spacing + col3Width + spacing + col4Width + spacing
  ];

  const headerY = doc.y;
  doc.font('Helvetica-Bold')
     .text('Product Name', colX[0], headerY, { width: col1Width, align: 'left' })
     .text('SKU', colX[1], headerY, { width: col2Width, align: 'left' })
     .text('Qty', colX[2], headerY, { width: col3Width, align: 'right' })
     .text('Price', colX[3], headerY, { width: col4Width, align: 'right' })
     .text('Total', colX[4], headerY, { width: col5Width, align: 'right' });
  doc.font('Helvetica');
  doc.moveTo(tableLeftMargin, headerY + 20).lineTo(tableRightMargin, headerY + 20).stroke();

  let y = headerY + 30;

  order.items.forEach(item => {
    const itemTotal = item.price * item.quantity;

    if (y + 25 > doc.page.height - 50) { // Check if new page is needed
      doc.addPage();
      y = 50; // Reset y for new page
      // Redraw headers on new page
      doc.font('Helvetica-Bold')
         .text('Product Name', colX[0], y, { width: col1Width, align: 'left' })
         .text('SKU', colX[1], y, { width: col2Width, align: 'left' })
         .text('Qty', colX[2], y, { width: col3Width, align: 'right' })
         .text('Price', colX[3], y, { width: col4Width, align: 'right' })
         .text('Total', colX[4], y, { width: col5Width, align: 'right' });
      doc.font('Helvetica');
      doc.moveTo(tableLeftMargin, y + 20).lineTo(tableRightMargin, y + 20).stroke();
      y += 30;
    }

    doc.text(item.name, colX[0], y, { width: col1Width, align: 'left' });
    doc.text(item.sku, colX[1], y, { width: col2Width, align: 'left' });
    doc.text(item.quantity.toString(), colX[2], y, { width: col3Width, align: 'right' });
    doc.text(`$${item.price.toFixed(2)}`, colX[3], y, { width: col4Width, align: 'right' });
    doc.text(`$${itemTotal.toFixed(2)}`, colX[4], y, { width: col5Width, align: 'right' });
    y += 20;
  });

  doc.moveDown();
  doc.fontSize(14).text(`Order Total: $${order.totalAmount.toFixed(2)}`, { align: 'right' });
  doc.moveDown();

  doc.fontSize(10).text('Report generated by ElectroMart Admin Panel.', 50, doc.page.height - 50);

  doc.end();
};


// Admin: Get all users with filters
router.get('/users', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const { role, isVerified, search } = req.query;
  let query = `SELECT id, email, firstName, lastName, role, companyName, licenseNumber, isVerified, licenseDocumentPath, createdAt FROM users WHERE 1=1`;
  const params = [];

  if (role) {
    query += ` AND role = ?`;
    params.push(role);
  }
  if (isVerified !== undefined) {
    query += ` AND isVerified = ?`;
    params.push(isVerified === 'true' || isVerified === '1' ? 1 : 0);
  }
  if (search) {
    query += ` AND (firstName LIKE ? OR lastName LIKE ? OR email LIKE ? OR companyName LIKE ? OR licenseNumber LIKE ?)`;
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
  }

  query += ` ORDER BY createdAt DESC`;

  db.all(query, params, (err, users) => {
    if (err) {
      console.error('Database error fetching users:', err);
      return res.status(500).json({ message: 'Database error' });
    }
    res.json(users);
  });
});

// Admin: Get single user details
router.get('/users/:id', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const { id } = req.params;
  db.get(`SELECT id, email, firstName, lastName, role, companyName, licenseNumber, isVerified, licenseDocumentPath, createdAt FROM users WHERE id = ?`, [id], (err, user) => {
    if (err) {
      console.error('Database error fetching user:', err);
      return res.status(500).json({ message: 'Database error' });
    }
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  });
});

// Admin: Update user verification status
router.put('/users/:id/verify', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const { id } = req.params;
  const { isVerified } = req.body;

  if (typeof isVerified !== 'boolean') {
    return res.status(400).json({ message: 'isVerified must be a boolean' });
  }

  db.run(`UPDATE users SET isVerified = ? WHERE id = ?`, [isVerified ? 1 : 0, id], function(err) {
    if (err) {
      console.error('Database error updating user verification:', err);
      return res.status(500).json({ message: 'Failed to update user verification status' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json({ message: `User verification status updated to ${isVerified}` });
  });
});

// Admin: Update user role
router.put('/users/:id/role', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const { id } = req.params;
  const { role } = req.body;

  const allowedRoles = ['consumer', 'electrician', 'seller', 'admin'];
  if (!allowedRoles.includes(role)) {
    return res.status(400).json({ message: 'Invalid role specified' });
  }

  db.run(`UPDATE users SET role = ? WHERE id = ?`, [role, id], function(err) {
    if (err) {
      console.error('Database error updating user role:', err);
      return res.status(500).json({ message: 'Failed to update user role' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json({ message: `User role updated to ${role}` });
  });
});

// Admin: Get all orders (for tracking purchases)
router.get('/orders', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const { page = 1, limit = 10, status, userId } = req.query;
  const offset = (page - 1) * limit;

  let query = `
    SELECT o.*, u.firstName, u.lastName, u.email, COUNT(oi.id) as itemCount
    FROM orders o
    JOIN users u ON o.userId = u.id
    LEFT JOIN order_items oi ON o.id = oi.orderId
    WHERE 1=1
  `;
  const params = [];

  if (status) {
    query += ` AND o.status = ?`;
    params.push(status);
  }
  if (userId) {
    query += ` AND o.userId = ?`;
    params.push(userId);
  }

  query += ` GROUP BY o.id ORDER BY o.createdAt DESC LIMIT ? OFFSET ?`;
  params.push(parseInt(limit), parseInt(offset));

  db.all(query, params, (err, orders) => {
    if (err) {
      console.error('Database error fetching all orders:', err);
      return res.status(500).json({ message: 'Database error' });
    }

    // Get total count for pagination
    let countQuery = `
      SELECT COUNT(*) as total
      FROM orders o
      JOIN users u ON o.userId = u.id
      WHERE 1=1
    `;
    const countParams = [];
    if (status) {
      countQuery += ` AND o.status = ?`;
      countParams.push(status);
    }
    if (userId) {
      countQuery += ` AND o.userId = ?`;
      countParams.push(userId);
    }

    db.get(countQuery, countParams, (err, result) => {
      if (err) {
        console.error('Database error fetching all orders count:', err);
        return res.status(500).json({ message: 'Database error' });
      }

      res.json({
        orders,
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

// Admin: Get details of a specific order (full details for admin)
router.get('/orders/:id', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const { id } = req.params;

  db.get(`
    SELECT o.*, u.firstName, u.lastName, u.email, u.role as userRole
    FROM orders o
    JOIN users u ON o.userId = u.id
    WHERE o.id = ?
  `, [id], (err, order) => {
    if (err) {
      console.error('Database error fetching admin order details:', err);
      return res.status(500).json({ message: 'Database error' });
    }
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    db.all(`
      SELECT oi.*, p.name, p.sku, p.imageUrl, p.sellerId, s.firstName as sellerFirstName, s.lastName as sellerLastName, s.companyName as sellerCompanyName
      FROM order_items oi
      JOIN products p ON oi.productId = p.id
      LEFT JOIN users s ON p.sellerId = s.id
      WHERE oi.orderId = ?
    `, [id], (err, items) => {
      if (err) {
        console.error('Database error fetching admin order items:', err);
        return res.status(500).json({ message: 'Database error' });
      }

      res.json({
        ...order,
        items
      });
    });
  });
});

// NEW: Admin: Export all orders to PDF
router.get('/orders/export/pdf', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    // Fetch all orders with customer details
    const orders = await new Promise((resolve, reject) => {
      const query = `
        SELECT o.*, u.firstName, u.lastName, u.email, u.role as userRole
        FROM orders o
        JOIN users u ON o.userId = u.id
        ORDER BY o.createdAt DESC
      `;
      db.all(query, [], (err, rows) => {
        if (err) reject(err);
        resolve(rows);
      });
    });

    if (orders.length === 0) {
      return res.status(404).json({ message: 'No orders found for export.' });
    }

    const doc = new PDFDocument({ margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="All_Orders_Report_${new Date().toISOString().slice(0,10)}.pdf"`);
    doc.pipe(res);

    doc.fontSize(24).text('ElectroMart - All Orders Report', { align: 'center' });
    doc.fontSize(12).text(`Report Date: ${new Date().toLocaleDateString()}`, { align: 'center' });
    doc.moveDown();

    let overallTotalRevenue = 0;

    for (const orderSummary of orders) {
      const order = await fetchOrderDetailsForPdf(orderSummary.id);
      if (order) {
        doc.addPage(); // Start each order on a new page
        doc.fontSize(18).text(`Order #${order.id}`, { underline: true });
        doc.moveDown(0.5);

        doc.fontSize(12).text(`Order Date: ${new Date(order.createdAt).toLocaleDateString()}`);
        doc.text(`Status: ${order.status.charAt(0).toUpperCase() + order.status.slice(1)}`);
        doc.text(`Total Amount: $${order.totalAmount.toFixed(2)}`);
        doc.text(`Payment Method: ${order.paymentMethod}`);
        doc.text(`Customer: ${order.firstName} ${order.lastName} (${order.email})`);
        doc.moveDown();

        doc.fontSize(14).text('Order Items:', { underline: true });
        doc.moveDown(0.5);

        const tableLeftMargin = 50;
        const tableRightMargin = doc.page.width - 50;
        const usableWidth = tableRightMargin - tableLeftMargin;

        const col1Width = 180; // Product Name
        const col2Width = 80;  // SKU
        const col3Width = 40;  // Qty
        const col4Width = 80;  // Price
        const col5Width = 80;  // Total
        
        const totalFixedColWidths = col1Width + col2Width + col3Width + col4Width + col5Width;
        const spacing = (usableWidth - totalFixedColWidths) / 4;

        const colX = [
          tableLeftMargin,
          tableLeftMargin + col1Width + spacing,
          tableLeftMargin + col1Width + spacing + col2Width + spacing,
          tableLeftMargin + col1Width + spacing + col2Width + spacing + col3Width + spacing,
          tableLeftMargin + col1Width + spacing + col2Width + spacing + col3Width + spacing + col4Width + spacing
        ];

        const headerY = doc.y;
        doc.font('Helvetica-Bold')
           .text('Product Name', colX[0], headerY, { width: col1Width, align: 'left' })
           .text('SKU', colX[1], headerY, { width: col2Width, align: 'left' })
           .text('Qty', colX[2], headerY, { width: col3Width, align: 'right' })
           .text('Price', colX[3], headerY, { width: col4Width, align: 'right' })
           .text('Total', colX[4], headerY, { width: col5Width, align: 'right' });
        doc.font('Helvetica');
        doc.moveTo(tableLeftMargin, headerY + 20).lineTo(tableRightMargin, headerY + 20).stroke();

        let y = headerY + 30;
        order.items.forEach(item => {
          const itemTotal = item.price * item.quantity;

          if (y + 25 > doc.page.height - 50) {
            doc.addPage();
            y = 50;
            doc.font('Helvetica-Bold')
               .text('Product Name', colX[0], y, { width: col1Width, align: 'left' })
               .text('SKU', colX[1], y, { width: col2Width, align: 'left' })
               .text('Qty', colX[2], y, { width: col3Width, align: 'right' })
               .text('Price', colX[3], y, { width: col4Width, align: 'right' })
               .text('Total', colX[4], y, { width: col5Width, align: 'right' });
            doc.font('Helvetica');
            doc.moveTo(tableLeftMargin, y + 20).lineTo(tableRightMargin, y + 20).stroke();
            y += 30;
          }

          doc.text(item.name, colX[0], y, { width: col1Width, align: 'left' });
          doc.text(item.sku, colX[1], y, { width: col2Width, align: 'left' });
          doc.text(item.quantity.toString(), colX[2], y, { width: col3Width, align: 'right' });
          doc.text(`$${item.price.toFixed(2)}`, colX[3], y, { width: col4Width, align: 'right' });
          doc.text(`$${itemTotal.toFixed(2)}`, colX[4], y, { width: col5Width, align: 'right' });
          y += 20;
        });
        doc.moveDown();
        doc.fontSize(14).text(`Order Total: $${order.totalAmount.toFixed(2)}`, { align: 'right' });
        overallTotalRevenue += order.totalAmount;
      }
    }

    doc.addPage();
    doc.fontSize(20).text('Overall Summary', { align: 'center' });
    doc.moveDown();
    doc.fontSize(16).text(`Total Revenue Across All Orders: $${overallTotalRevenue.toFixed(2)}`, { align: 'center' });
    doc.fontSize(12).text(`Total Orders: ${orders.length}`, { align: 'center' });
    doc.moveDown();
    doc.fontSize(10).text('Report generated by ElectroMart Admin Panel.', { align: 'center' });

    doc.end();

  } catch (err) {
    console.error('Error generating PDF for all orders report:', err);
    res.status(500).json({ message: 'Failed to generate all orders report PDF.' });
  }
});


// Admin: Update order status
router.put('/orders/:id/status', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const allowedStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({ message: 'Invalid order status' });
  }

  db.run(`UPDATE orders SET status = ? WHERE id = ?`, [status, id], function(err) {
    if (err) {
      console.error('Database error updating order status:', err);
      return res.status(500).json({ message: 'Failed to update order status' });
    }

    if (this.changes === 0) {
      return res.status(404).json({ message: 'Order not found' });
    }
    res.json({ message: `Order #${id} status updated to ${status}` });
  });
});

// Admin: Update product electrician price (discount)
router.put('/products/:id/electrician-price', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const { id } = req.params;
  const { electricianPrice } = req.body;

  if (typeof electricianPrice !== 'number' || electricianPrice < 0) {
    return res.status(400).json({ message: 'Electrician price must be a non-negative number' });
  }

  db.run(`UPDATE products SET electricianPrice = ? WHERE id = ?`, [electricianPrice, id], function(err) {
    if (err) {
      console.error('Database error updating electrician price:', err);
      return res.status(500).json({ message: 'Failed to update electrician price' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json({ message: `Electrician price for product #${id} updated to $${electricianPrice.toFixed(2)}` });
  });
});

// Admin: Get overall analytics (total revenue, total orders, total users, etc.)
router.get('/analytics', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const analytics = {};

  db.get(`SELECT SUM(totalAmount) as totalRevenue FROM orders WHERE status != 'cancelled'`, (err, result) => {
    if (err) { console.error('Error fetching total revenue:', err); }

    analytics.totalRevenue = result?.totalRevenue || 0;

    db.get(`SELECT COUNT(id) as totalOrders FROM orders`, (err, result) => {
      if (err) { console.error('Error fetching total orders:', err); }

      analytics.totalOrders = result?.totalOrders || 0;

      db.get(`SELECT COUNT(id) as totalUsers FROM users`, (err, result) => {
        if (err) { console.error('Error fetching total users:', err); }

        analytics.totalUsers = result?.totalUsers || 0;

        db.get(`SELECT COUNT(id) as totalProducts FROM products WHERE isActive = 1`, (err, result) => {
          if (err) { console.error('Error fetching total products:', err); }

          analytics.totalProducts = result?.totalProducts || 0;

          db.get(`SELECT COUNT(id) as unverifiedElectricians FROM users WHERE role = 'electrician' AND isVerified = 0`, (err, result) => {
            if (err) { console.error('Error fetching unverified electricians:', err); }

            analytics.unverifiedElectricians = result?.unverifiedElectricians || 0;

            res.json(analytics);
          });
        });
      });
    });
  });
});

// NEW: Admin: Get all measurement units
router.get('/measurement-units', authenticateToken, authorizeRoles('admin'), (req, res) => {
  db.all("SELECT id, name, displayUnit FROM measurement_units ORDER BY name", (err, units) => {
    if (err) {
      console.error('Database error fetching measurement units:', err);
      return res.status(500).json({ message: 'Database error' });
    }
    res.json(units);
  });
});

// NEW: Admin: Create a new measurement unit
router.post('/measurement-units', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const { name, displayUnit } = req.body;
  if (!name || !displayUnit) {
    return res.status(400).json({ message: 'Name and display unit are required.' });
  }

  db.run("INSERT INTO measurement_units (name, displayUnit) VALUES (?, ?)", [name, displayUnit], function(err) {
    if (err) {
      console.error('Database error creating measurement unit:', err);
      if (err.code === 'SQLITE_CONSTRAINT') {
        return res.status(400).json({ message: 'Measurement unit with this name already exists.' });
      }
      return res.status(500).json({ message: 'Failed to create measurement unit.' });
    }
    res.status(201).json({ message: 'Measurement unit created successfully', id: this.lastID });
  });
});

// NEW: Admin: Update a measurement unit
router.put('/measurement-units/:id', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const { id } = req.params;
  const { name, displayUnit } = req.body;
  if (!name || !displayUnit) {
    return res.status(400).json({ message: 'Name and display unit are required.' });
  }

  db.run("UPDATE measurement_units SET name = ?, displayUnit = ? WHERE id = ?", [name, displayUnit, id], function(err) {
    if (err) {
      console.error('Database error updating measurement unit:', err);
      if (err.code === 'SQLITE_CONSTRAINT') {
        return res.status(400).json({ message: 'Measurement unit with this name already exists.' });
      }
      return res.status(500).json({ message: 'Failed to update measurement unit.' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ message: 'Measurement unit not found.' });
    }
    res.json({ message: 'Measurement unit updated successfully' });
  });
});

// NEW: Admin: Delete a measurement unit
router.delete('/measurement-units/:id', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const { id } = req.params;

  db.run("DELETE FROM measurement_units WHERE id = ?", [id], function(err) {
    if (err) {
      console.error('Database error deleting measurement unit:', err);
      return res.status(500).json({ message: 'Failed to delete measurement unit.' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ message: 'Measurement unit not found.' });
    }
    res.json({ message: 'Measurement unit deleted successfully' });
  });
});

module.exports = router;