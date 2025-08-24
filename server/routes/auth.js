const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult, check } = require('express-validator');
const { db } = require('../database/init');
const { authenticateToken } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs'); // Import fs for file deletion

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/licenses/';
    // Ensure the directory exists
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir); 
  },
  filename: (req, file, cb) => {
    // Use a more robust filename, e.g., original name + timestamp
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `${file.fieldname}-${uniqueSuffix}${path.extname(file.originalname)}`);
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB file size limit
  fileFilter: (req, file, cb) => {
    const filetypes = /jpeg|jpg|png|pdf/;
    const mimetype = filetypes.test(file.mimetype);
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());

    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error('Only images (jpeg, jpg, png) and PDF files are allowed!'));
  }
});

// Register
router.post('/register', 
  upload.single('licenseDocument'),
  [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 6 }),
    body('firstName').trim().isLength({ min: 1 }),
    body('lastName').trim().isLength({ min: 1 }),
    body('role').isIn(['consumer', 'electrician', 'seller']),
    // Corrected: Use 'check' to validate req.file directly for electricians
    check('licenseDocument').custom((value, { req }) => {
      if (req.body.role === 'electrician' && !req.file) {
        throw new Error('License document is required for electricians.');
      }
      return true;
    })
  ], 
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        // If there's a file but validation fails, delete the uploaded file
        if (req.file) {
          fs.unlink(req.file.path, (err) => {
            if (err) console.error('Error deleting uploaded file (validation failed):', err);
          });
        }
        return res.status(400).json({ errors: errors.array() });
      }

      const { email, password, firstName, lastName, role, companyName, licenseNumber } = req.body;
      const licenseDocumentPath = req.file ? req.file.path : null;

      // Check if user exists
      db.get("SELECT * FROM users WHERE email = ?", [email], async (err, user) => {
        if (err) {
          console.error('Database error:', err);
          // If there's a file and DB error, delete the uploaded file
          if (req.file) {
            fs.unlink(req.file.path, (err) => {
              if (err) console.error('Error deleting uploaded file (DB error):', err);
            });
          }
          return res.status(500).json({ message: 'Database error' });
        }
        
        if (user) {
          // If user exists, delete the uploaded file
          if (req.file) {
            fs.unlink(req.file.path, (err) => {
              if (err) console.error('Error deleting uploaded file (user exists):', err);
            });
          }
          return res.status(400).json({ message: 'User already exists' });
        }

        try {
          // Hash password
          const hashedPassword = await bcrypt.hash(password, 10);

          // Insert user
          db.run(`
            INSERT INTO users (email, password, firstName, lastName, role, companyName, licenseNumber, isVerified, licenseDocumentPath)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
          `, [email, hashedPassword, firstName, lastName, role, companyName || null, licenseNumber || null, role === 'electrician' ? 0 : 1, licenseDocumentPath], function(err) {
            if (err) {
              console.error('Insert error:', err);
              // If there's a file and insert error, delete the uploaded file
              if (req.file) {
                fs.unlink(req.file.path, (err) => {
                  if (err) console.error('Error deleting uploaded file (insert error):', err);
                });
              }
              return res.status(500).json({ message: 'Failed to create user' });
            }

            const token = jwt.sign(
              { userId: this.lastID, email, role },
              process.env.JWT_SECRET,
              { expiresIn: '24h' }
            );

            res.status(201).json({
              message: 'User created successfully',
              token,
              user: {
                id: this.lastID,
                email,
                firstName,
                lastName,
                role,
                isVerified: role === 'electrician' ? 0 : 1 // Reflect initial verification status
              }
            });
          });
        } catch (hashError) {
          console.error('Hash error:', hashError);
          // If there's a file and hash error, delete the uploaded file
          if (req.file) {
            fs.unlink(req.file.path, (err) => {
              if (err) console.error('Error deleting uploaded file (hash error):', err);
            });
          }
          return res.status(500).json({ message: 'Server error' });
        }
      });
    } catch (error) {
      console.error('Register error:', error);
      // Catch any other unexpected errors and delete file if present
      if (req.file) {
        fs.unlink(req.file.path, (err) => {
          if (err) console.error('Error deleting uploaded file (general error):', err);
        });
      }
      res.status(500).json({ message: 'Server error' });
    }
});

// Login
router.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').exists()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    db.get("SELECT * FROM users WHERE email = ?", [email], async (err, user) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ message: 'Database error' });
      }
      
      if (!user) {
        return res.status(400).json({ message: 'Invalid credentials' });
      }

      try {
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
          return res.status(400).json({ message: 'Invalid credentials' });
        }

        const token = jwt.sign(
          { userId: user.id, email: user.email, role: user.role },
          process.env.JWT_SECRET,
          { expiresIn: '24h' }
        );

        res.json({
          message: 'Login successful',
          token,
          user: {
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            role: user.role,
            isVerified: user.isVerified // Include isVerified in login response
          }
        });
      } catch (compareError) {
        console.error('Compare error:', compareError);
        return res.status(500).json({ message: 'Server error' });
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get current user
router.get('/me', authenticateToken, (req, res) => {
  db.get("SELECT id, email, firstName, lastName, role, companyName, licenseNumber, isVerified, licenseDocumentPath FROM users WHERE id = ?",
    [req.user.userId], (err, user) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ message: 'Database error' });
    }
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  });
});

module.exports = router;