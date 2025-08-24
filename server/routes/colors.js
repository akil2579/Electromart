const express = require('express');
const { db } = require('../database/init');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Get all colors (accessible by anyone, for product forms/filters)
router.get('/', (req, res) => {
  db.all("SELECT id, name, hexCode FROM colors ORDER BY name", (err, colors) => {
    if (err) {
      console.error('Database error fetching colors:', err);
      return res.status(500).json({ message: 'Database error' });
    }
    res.json(colors);
  });
});

// Create a new color (Admin only)
router.post('/', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const { name, hexCode } = req.body;
  if (!name || name.trim() === '' || !hexCode || hexCode.trim() === '') {
    return res.status(400).json({ message: 'Color name and hex code are required.' });
  }

  db.run("INSERT INTO colors (name, hexCode) VALUES (?, ?)", [name, hexCode], function(err) {
    if (err) {
      console.error('Database error creating color:', err);
      if (err.code === 'SQLITE_CONSTRAINT') {
        return res.status(400).json({ message: 'Color with this name already exists.' });
      }
      return res.status(500).json({ message: 'Failed to create color.' });
    }
    res.status(201).json({ message: 'Color created successfully', id: this.lastID, name, hexCode });
  });
});

// Update a color (Admin only)
router.put('/:id', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const { id } = req.params;
  const { name, hexCode } = req.body;
  if (!name || name.trim() === '' || !hexCode || hexCode.trim() === '') {
    return res.status(400).json({ message: 'Color name and hex code are required.' });
  }

  db.run("UPDATE colors SET name = ?, hexCode = ? WHERE id = ?", [name, hexCode, id], function(err) {
    if (err) {
      console.error('Database error updating color:', err);
      if (err.code === 'SQLITE_CONSTRAINT') {
        return res.status(400).json({ message: 'Color with this name already exists.' });
      }
      return res.status(500).json({ message: 'Failed to update color.' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ message: 'Color not found.' });
    }
    res.json({ message: 'Color updated successfully' });
  });
});

// Delete a color (Admin only)
router.delete('/:id', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const { id } = req.params;

  // Products linked to this color will have their colorId set to NULL due to ON DELETE SET NULL
  db.run("DELETE FROM colors WHERE id = ?", [id], function(err) {
    if (err) {
      console.error('Database error deleting color:', err);
      return res.status(500).json({ message: 'Failed to delete color.' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ message: 'Color not found.' });
    }
    res.json({ message: 'Color deleted successfully' });
  });
});

module.exports = router;