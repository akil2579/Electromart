const express = require('express');
const { db } = require('../database/init');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const PDFDocument = require('pdfkit'); // Import PDFDocument

const router = express.Router();

// Helper function to fetch order details with items for PDF generation
const fetchOrderDetailsForPdf = (orderId, userId, isSellerView = false, sellerId = null) => {
  return new Promise((resolve, reject) => {
    let orderQuery = `SELECT * FROM orders WHERE id = ?`;
    let orderParams = [orderId];

    if (!isSellerView) { // For consumer view, ensure order belongs to the user
      orderQuery += ` AND userId = ?`;
      orderParams.push(userId);
    }

    db.get(orderQuery, orderParams, (err, order) => {
      if (err) {
        return reject(err);
      }
      if (!order) {
        return resolve(null); // Order not found or not accessible by user/seller
      }

      let itemsQuery = `
        SELECT oi.*, p.name, p.sku, p.imageUrl, p.sellerId, u.firstName as sellerFirstName, u.lastName as sellerLastName, u.companyName as sellerCompanyName
        FROM order_items oi
        JOIN products p ON oi.productId = p.id
        LEFT JOIN users u ON p.sellerId = u.id
        WHERE oi.orderId = ?
      `;
      let itemsParams = [orderId];

      if (isSellerView) { // For seller view, only include their products
        itemsQuery += ` AND p.sellerId = ?`;
        itemsParams.push(sellerId);
      }

      db.all(itemsQuery, itemsParams, (err, items) => {
        if (err) {
          return reject(err);
        }

        if (isSellerView && items.length === 0) {
          return resolve(null); // No items from this seller in this order
        }

        // Fetch customer details for seller/admin view
        db.get(`SELECT firstName, lastName, email FROM users WHERE id = ?`, [order.userId], (err, customer) => {
          if (err) {
            console.error('Error fetching customer details for PDF:', err);
            // Continue without customer details if error, or reject if critical
            return reject(err);
          }

          const orderWithItems = {
            ...order,
            customer: customer || { firstName: 'Unknown', lastName: 'User', email: 'N/A' },
            items
          };

          resolve(orderWithItems);
        });
      });
    });
  });
};

// Helper function to generate PDF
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
  doc.fontSize(12).text(`Name: ${order.customer.firstName} ${order.customer.lastName}`);
  doc.text(`Email: ${order.customer.email}`);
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

  // Define column widths and positions
  const col1Width = 180; // Product Name
  const col2Width = 80;  // SKU
  const col3Width = 40;  // Qty
  const col4Width = 80;  // Price
  const col5Width = 80;  // Total
  
  // Calculate spacing between columns to fill usableWidth
  const totalFixedColWidths = col1Width + col2Width + col3Width + col4Width + col5Width;
  const spacing = (usableWidth - totalFixedColWidths) / 4; // 4 gaps for 5 columns

  const colX = [
    tableLeftMargin,
    tableLeftMargin + col1Width + spacing,
    tableLeftMargin + col1Width + spacing + col2Width + spacing,
    tableLeftMargin + col1Width + spacing + col2Width + spacing + col3Width + spacing,
    tableLeftMargin + col1Width + spacing + col2Width + spacing + col3Width + spacing + col4Width + spacing
  ];

  // Header row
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
  let sellerTotal = 0;

  order.items.forEach(item => {
    const itemPrice = item.price; // Price already adjusted for electrician if applicable
    const itemTotal = itemPrice * item.quantity;
    sellerTotal += itemTotal; // Sum up for seller's total

    // Check for page break before drawing item
    if (y + 25 > doc.page.height - 50) { // 25 is approx height of a row + padding, 50 is bottom margin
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
    doc.text(`$${itemPrice.toFixed(2)}`, colX[3], y, { width: col4Width, align: 'right' });
    doc.text(`$${itemTotal.toFixed(2)}`, colX[4], y, { width: col5Width, align: 'right' });
    y += 20; // Advance y for the next row
  });

  doc.moveDown();
  doc.fontSize(14).text(`Subtotal: $${sellerTotal.toFixed(2)}`, { align: 'right' });
  doc.fontSize(10).text('Shipping and taxes calculated separately.', { align: 'right' });
  doc.moveDown();

  doc.fontSize(10).text('Thank you for your business!', 50, doc.page.height - 50);

  doc.end();
};

// Get user's orders (consumer's purchases)
router.get('/', authenticateToken, (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;

  const query = `
    SELECT o.*, COUNT(oi.id) as itemCount
    FROM orders o
    LEFT JOIN order_items oi ON o.id = oi.orderId
    WHERE o.userId = ?
    GROUP BY o.id
    ORDER BY o.createdAt DESC
    LIMIT ? OFFSET ?
  `;

  db.all(query, [req.user.userId, parseInt(limit), parseInt(offset)], (err, orders) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ message: 'Database error' });
    }

    res.json(orders);
  });
});

// Get order details (consumer's view)
router.get('/:id', authenticateToken, (req, res) => {
  const { id } = req.params;

  // First get the order
  db.get(`
    SELECT * FROM orders WHERE id = ? AND userId = ?
  `, [id, req.user.userId], (err, order) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ message: 'Database error' });
    }
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Get order items
    db.all(`
      SELECT oi.*, p.name, p.sku, p.imageUrl
      FROM order_items oi
      JOIN products p ON oi.productId = p.id
      WHERE oi.orderId = ?
    `, [id], (err, items) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ message: 'Database error' });
      }

      res.json({
        ...order,
        items
      });
    });
  });
});

// NEW: Export user's specific order to PDF
router.get('/export/:id/pdf', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const userId = req.user.userId;

  try {
    const order = await fetchOrderDetailsForPdf(id, userId, false);
    if (!order) {
      return res.status(404).json({ message: 'Order not found or not accessible.' });
    }
    generateOrderPdf(res, order, `Order Summary - ElectroMart`);
  } catch (err) {
    console.error('Error generating PDF for user order:', err);
    res.status(500).json({ message: 'Failed to generate PDF.' });
  }
});

// NEW: Get seller's relevant orders (orders containing their products)
router.get('/seller', authenticateToken, authorizeRoles('seller', 'admin'), (req, res) => {
  const sellerId = req.user.userId;
  const { page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;

  const query = `
    SELECT DISTINCT o.id, o.userId, o.status, o.totalAmount, o.shippingAddress, o.billingAddress, o.paymentMethod, o.notes, o.createdAt
    FROM orders o
    JOIN order_items oi ON o.id = oi.orderId
    JOIN products p ON oi.productId = p.id
    WHERE p.sellerId = ?
    ORDER BY o.createdAt DESC
    LIMIT ? OFFSET ?
  `;

  db.all(query, [sellerId, parseInt(limit), parseInt(offset)], (err, orders) => {
    if (err) {
      console.error('Database error fetching seller orders:', err);
      return res.status(500).json({ message: 'Database error' });
    }

    // Get total count for pagination
    const countQuery = `
      SELECT COUNT(DISTINCT o.id) as total
      FROM orders o
      JOIN order_items oi ON o.id = oi.orderId
      JOIN products p ON oi.productId = p.id
      WHERE p.sellerId = ?
    `;
    db.get(countQuery, [sellerId], (err, result) => {
      if (err) {
        console.error('Database error fetching seller orders count:', err);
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

// NEW: Get details of a specific order for a seller (only showing their products)
router.get('/seller/:id', authenticateToken, authorizeRoles('seller', 'admin'), (req, res) => {
  const { id } = req.params;
  const sellerId = req.user.userId;

  // First, get the order details
  db.get(`SELECT * FROM orders WHERE id = ?`, [id], (err, order) => {
    if (err) {
      console.error('Database error fetching seller order details:', err);
      return res.status(500).json({ message: 'Database error' });
    }
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Then, get order items that belong to this seller's products within this order
    db.all(`
      SELECT oi.*, p.name, p.sku, p.imageUrl, p.sellerId
      FROM order_items oi
      JOIN products p ON oi.productId = p.id
      WHERE oi.orderId = ? AND p.sellerId = ?
    `, [id, sellerId], (err, items) => {
      if (err) {
        console.error('Database error fetching seller order items:', err);
        return res.status(500).json({ message: 'Database error' });
      }

      // If no items from this seller are in this order, it's an unauthorized access or wrong order ID
      if (items.length === 0) {
        return res.status(404).json({ message: 'Order not found or does not contain your products.' });
      }

      // Calculate total amount for this seller's items in this order
      const sellerTotalAmount = items.reduce((sum, item) => sum + (item.quantity * item.price), 0);

      res.json({
        ...order,
        items,
        sellerTotalAmount // Add seller-specific total
      });
    });
  });
});

// NEW: Export seller's sales orders to PDF
router.get('/seller/export/pdf', authenticateToken, authorizeRoles('seller', 'admin'), async (req, res) => {
  const sellerId = req.user.userId;

  try {
    // Fetch all orders relevant to this seller
    const orders = await new Promise((resolve, reject) => {
      const query = `
        SELECT DISTINCT o.id, o.userId, o.status, o.totalAmount, o.shippingAddress, o.billingAddress, o.paymentMethod, o.notes, o.createdAt
        FROM orders o
        JOIN order_items oi ON o.id = oi.orderId
        JOIN products p ON oi.productId = p.id
        WHERE p.sellerId = ?
        ORDER BY o.createdAt DESC
      `;
      db.all(query, [sellerId], (err, rows) => {
        if (err) reject(err);
        resolve(rows);
      });
    });

    if (orders.length === 0) {
      return res.status(404).json({ message: 'No sales orders found for export.' });
    }

    const doc = new PDFDocument({ margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="Seller_Sales_Report_${new Date().toISOString().slice(0,10)}.pdf"`);
    doc.pipe(res);

    doc.fontSize(24).text('ElectroMart - Seller Sales Report', { align: 'center' });
    doc.fontSize(12).text(`Report Date: ${new Date().toLocaleDateString()}`, { align: 'center' });
    doc.moveDown();

    let overallTotalRevenue = 0;

    for (const orderSummary of orders) {
      const order = await fetchOrderDetailsForPdf(orderSummary.id, orderSummary.userId, true, sellerId);
      if (order) {
        doc.addPage(); // Start each order on a new page
        doc.fontSize(18).text(`Sales Order #${order.id}`, { underline: true });
        doc.moveDown(0.5);

        doc.fontSize(12).text(`Order Date: ${new Date(order.createdAt).toLocaleDateString()}`);
        doc.text(`Status: ${order.status.charAt(0).toUpperCase() + order.status.slice(1)}`);
        doc.text(`Customer: ${order.customer.firstName} ${order.customer.lastName} (${order.customer.email})`);
        doc.moveDown();

        doc.fontSize(14).text('Items from Your Store:', { underline: true });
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
        doc.moveTo(tableLeftMargin, y + 20).lineTo(tableRightMargin, y + 20).stroke();
        y += 30;

        order.items.forEach(item => {
          const itemPrice = item.price;
          const itemTotal = itemPrice * item.quantity;
          currentOrderSellerTotal += itemTotal;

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
          doc.text(`$${itemPrice.toFixed(2)}`, colX[3], y, { width: col4Width, align: 'right' });
          doc.text(`$${itemTotal.toFixed(2)}`, colX[4], y, { width: col5Width, align: 'right' });
          y += 20;
        });
        doc.moveDown();
        doc.fontSize(14).text(`Your Sales Total for this Order: $${currentOrderSellerTotal.toFixed(2)}`, { align: 'right' });
        overallTotalRevenue += currentOrderSellerTotal;
      }
    }

    doc.addPage();
    doc.fontSize(20).text('Overall Sales Summary', { align: 'center' });
    doc.moveDown();
    doc.fontSize(16).text(`Total Revenue from Your Sales: $${overallTotalRevenue.toFixed(2)}`, { align: 'center' });
    doc.fontSize(12).text(`Total Orders Processed: ${orders.length}`, { align: 'center' });
    doc.moveDown();
    doc.fontSize(10).text('Report generated by ElectroMart.', { align: 'center' });

    doc.end();

  } catch (err) {
    console.error('Error generating PDF for seller sales report:', err);
    res.status(500).json({ message: 'Failed to generate sales report PDF.' });
  }
});


// Create order from cart (no changes)
router.post('/', authenticateToken, (req, res) => {
  const { shippingAddress, billingAddress, paymentMethod, notes, deliveryLatitude, deliveryLongitude } = req.body;
  const userId = req.user.userId;

  // Get cart items with product details
  db.all(`
    SELECT c.*, p.name, p.basePrice, p.electricianPrice, p.stockQuantity
    FROM cart c
    JOIN products p ON c.productId = p.id
    WHERE c.userId = ? AND p.isActive = 1
  `, [userId], (err, cartItems) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ message: 'Database error' });
    }
    if (cartItems.length === 0) {
      return res.status(400).json({ message: 'Cart is empty' });
    }

    // Check stock availability
    for (let item of cartItems) {
      if (item.quantity > item.stockQuantity) {
        return res.status(400).json({ 
          message: `Insufficient stock for ${item.name}. Available: ${item.stockQuantity}` 
        });
      }
    }

    // Calculate total
    let totalAmount = 0;
    cartItems.forEach(item => {
      const price = req.user.role === 'electrician' && item.electricianPrice 
        ? item.electricianPrice 
        : item.basePrice;
      totalAmount += price * item.quantity;
    });

    // Create order
    db.run(`
      INSERT INTO orders (userId, totalAmount, shippingAddress, billingAddress, paymentMethod, notes, deliveryLatitude, deliveryLongitude)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [userId, totalAmount, shippingAddress, billingAddress, paymentMethod || 'card', notes || '', deliveryLatitude || null, deliveryLongitude || null], function(err) {
      if (err) {
        console.error('Order creation error:', err);
        return res.status(500).json({ message: 'Failed to create order' });
      }

      const orderId = this.lastID;

      // Insert order items
      let itemsProcessed = 0;
      const totalItems = cartItems.length;

      cartItems.forEach(item => {
        const price = req.user.role === 'electrician' && item.electricianPrice 
          ? item.electricianPrice 
          : item.basePrice;

        // Insert order item
        db.run(`
          INSERT INTO order_items (orderId, productId, quantity, price)
          VALUES (?, ?, ?, ?)
        `, [orderId, item.productId, item.quantity, price], (err) => {
          if (err) {
            console.error('Order item error:', err);
            return res.status(500).json({ message: 'Failed to create order item' });
          }

          // Update product stock
          db.run(`
            UPDATE products SET stockQuantity = stockQuantity - ? WHERE id = ?
          `, [item.quantity, item.productId], (err) => {
            if (err) {
              console.error('Stock update error:', err);
            }

            itemsProcessed++;
            if (itemsProcessed === totalItems) {
              // Clear cart
              db.run('DELETE FROM cart WHERE userId = ?', [userId], (err) => {
                if (err) {
                  console.error('Failed to clear cart:', err);
                }

                res.status(201).json({
                  message: 'Order created successfully',
                  orderId: orderId,
                  totalAmount: totalAmount
                });
              });
            }
          });
        });
      });
    });
  });
});

module.exports = router;