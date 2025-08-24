const express = require('express');
const { db } = require('../database/init');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Get all brands (accessible by anyone, for dropdowns)
router.get('/', (req, res) => {
  db.all("SELECT id, name FROM brands ORDER BY name", (err, brands) => {
    if (err) {
      console.error('Database error fetching brands:', err);
      return res.status(500).json({ message: 'Database error' });
    }
    res.json(brands);
  });
});

// Create a new brand (Admin or Seller only)
router.post('/', authenticateToken, authorizeRoles('admin', 'seller'), (req, res) => {
  const { name } = req.body;
  if (!name || name.trim() === '') {
    return res.status(400).json({ message: 'Brand name is required.' });
  }

  db.run("INSERT INTO brands (name) VALUES (?)", [name], function(err) {
    if (err) {
      console.error('Database error creating brand:', err);
      if (err.code === 'SQLITE_CONSTRAINT') {
        return res.status(400).json({ message: 'Brand with this name already exists.' });
      }
      return res.status(500).json({ message: 'Failed to create brand.' });
    }
    res.status(201).json({ message: 'Brand created successfully', id: this.lastID, name });
  });
});

// Update a brand (Admin or Seller only)
router.put('/:id', authenticateToken, authorizeRoles('admin', 'seller'), (req, res) => {
  const { id } = req.params;
  const { name } = req.body;
  if (!name || name.trim() === '') {
    return res.status(400).json({ message: 'Brand name is required.' });
  }

  db.run("UPDATE brands SET name = ? WHERE id = ?", [name, id], function(err) {
    if (err) {
      console.error('Database error updating brand:', err);
      if (err.code === 'SQLITE_CONSTRAINT') {
        return res.status(400).json({ message: 'Brand with this name already exists.' });
      }
      return res.status(500).json({ message: 'Failed to update brand.' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ message: 'Brand not found.' });
    }
    res.json({ message: 'Brand updated successfully' });
  });
});

// Delete a brand (Admin only)
router.delete('/:id', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const { id } = req.params;

  // Optional: Before deleting, you might want to check if any products are linked to this brand
  // and either prevent deletion, or set their brandId to NULL.
  // Our schema already has ON DELETE SET NULL for products.brandId, so it will handle this automatically.

  db.run("DELETE FROM brands WHERE id = ?", [id], function(err) {
    if (err) {
      console.error('Database error deleting brand:', err);
      return res.status(500).json({ message: 'Failed to delete brand.' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ message: 'Brand not found.' });
    }
    res.json({ message: 'Brand deleted successfully' });
  });
});

module.exports = router;