const express = require('express');
const { db } = require('../database/init');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Get all categories (accessible by anyone, for product forms/filters)
router.get('/', (req, res) => {
  db.all("SELECT id, name, description, parentId FROM categories ORDER BY name", (err, categories) => {
    if (err) {
      console.error('Database error fetching categories:', err);
      return res.status(500).json({ message: 'Database error' });
    }
    res.json(categories);
  });
});

// Create a new category (Admin only)
router.post('/', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const { name, description, parentId } = req.body;
  if (!name || name.trim() === '') {
    return res.status(400).json({ message: 'Category name is required.' });
  }

  db.run("INSERT INTO categories (name, description, parentId) VALUES (?, ?, ?)", [name, description || null, parentId || null], function(err) {
    if (err) {
      console.error('Database error creating category:', err);
      if (err.code === 'SQLITE_CONSTRAINT') {
        return res.status(400).json({ message: 'Category with this name already exists.' });
      }
      return res.status(500).json({ message: 'Failed to create category.' });
    }
    res.status(201).json({ message: 'Category created successfully', id: this.lastID, name, description, parentId });
  });
});

// Update a category (Admin only)
router.put('/:id', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const { id } = req.params;
  const { name, description, parentId } = req.body;
  if (!name || name.trim() === '') {
    return res.status(400).json({ message: 'Category name is required.' });
  }

  db.run("UPDATE categories SET name = ?, description = ?, parentId = ? WHERE id = ?", [name, description || null, parentId || null, id], function(err) {
    if (err) {
      console.error('Database error updating category:', err);
      if (err.code === 'SQLITE_CONSTRAINT') {
        return res.status(400).json({ message: 'Category with this name already exists.' });
      }
      return res.status(500).json({ message: 'Failed to update category.' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ message: 'Category not found.' });
    }
    res.json({ message: 'Category updated successfully' });
  });
});

// Delete a category (Admin only)
router.delete('/:id', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const { id } = req.params;

  // Products linked to this category will have their categoryId set to NULL due to ON DELETE SET NULL
  db.run("DELETE FROM categories WHERE id = ?", [id], function(err) {
    if (err) {
      console.error('Database error deleting category:', err);
      return res.status(500).json({ message: 'Failed to delete category.' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ message: 'Category not found.' });
    }
    res.json({ message: 'Category deleted successfully' });
  });
});

module.exports = router;