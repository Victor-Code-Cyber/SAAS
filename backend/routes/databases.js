import express from 'express';
import { body, validationResult } from 'express-validator';
import { authenticateToken } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { getDatabase } from '../database/init.js';

const router = express.Router();

// List available pre-built databases
router.get('/prebuilt', asyncHandler(async (req, res) => {
  const { category, industry, size } = req.query;
  const db = getDatabase();

  let query = `
    SELECT id, name, description, category, industry, size, 
           record_count, price, features, created_at
    FROM prebuilt_databases 
    WHERE is_active = 1
  `;
  const params = [];

  if (category) {
    query += ' AND category = ?';
    params.push(category);
  }

  if (industry) {
    query += ' AND industry = ?';
    params.push(industry);
  }

  if (size) {
    query += ' AND size = ?';
    params.push(size);
  }

  query += ' ORDER BY created_at DESC';

  const databases = await db.all(query, params);

  res.json({ databases });
}));

// Get specific pre-built database details
router.get('/prebuilt/:id', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const db = getDatabase();

  const database = await db.get(`
    SELECT id, name, description, category, industry, size, 
           record_count, price, features, sample_data, created_at
    FROM prebuilt_databases 
    WHERE id = ? AND is_active = 1
  `, [id]);

  if (!database) {
    return res.status(404).json({ error: 'Database not found' });
  }

  res.json({ database });
}));

// Purchase a pre-built database
router.post('/purchase', authenticateToken, [
  body('databaseId').isInt(),
  body('paymentMethod').optional().isString()
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: 'Validation failed', details: errors.array() });
  }

  const { databaseId, paymentMethod = 'credit_card' } = req.body;
  const db = getDatabase();

  // Get database details
  const database = await db.get(`
    SELECT id, name, price, record_count
    FROM prebuilt_databases 
    WHERE id = ? AND is_active = 1
  `, [databaseId]);

  if (!database) {
    return res.status(404).json({ error: 'Database not found' });
  }

  // Check if user already purchased this database
  const existingPurchase = await db.get(`
    SELECT id FROM user_purchases 
    WHERE user_id = ? AND database_id = ?
  `, [req.user.id, databaseId]);

  if (existingPurchase) {
    return res.status(409).json({ error: 'Database already purchased' });
  }

  // Create purchase record
  const purchaseResult = await db.run(`
    INSERT INTO user_purchases (user_id, database_id, amount, payment_method, 
                               purchase_date, status)
    VALUES (?, ?, ?, ?, datetime('now'), 'completed')
  `, [req.user.id, databaseId, database.price, paymentMethod]);

  const purchaseId = purchaseResult.lastID;

  res.status(201).json({
    message: 'Database purchased successfully',
    purchase: {
      id: purchaseId,
      databaseId,
      amount: database.price,
      recordCount: database.record_count,
      purchaseDate: new Date().toISOString()
    }
  });
}));

// List user's purchased databases
router.get('/purchased', authenticateToken, asyncHandler(async (req, res) => {
  const db = getDatabase();

  const purchases = await db.all(`
    SELECT up.id, up.purchase_date, up.amount, up.status,
           pdb.id as database_id, pdb.name, pdb.description, 
           pdb.category, pdb.industry, pdb.record_count
    FROM user_purchases up
    JOIN prebuilt_databases pdb ON up.database_id = pdb.id
    WHERE up.user_id = ?
    ORDER BY up.purchase_date DESC
  `, [req.user.id]);

  res.json({ purchases });
}));

// Create custom database request
router.post('/custom', authenticateToken, [
  body('name').notEmpty(),
  body('description').notEmpty(),
  body('requirements').notEmpty(),
  body('estimatedRecords').isInt({ min: 1 }),
  body('budget').optional().isFloat({ min: 0 })
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: 'Validation failed', details: errors.array() });
  }

  const { name, description, requirements, estimatedRecords, budget } = req.body;
  const db = getDatabase();

  // Create custom database request
  const result = await db.run(`
    INSERT INTO custom_database_requests (user_id, name, description, requirements,
                                        estimated_records, budget, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
  `, [req.user.id, name, description, requirements, estimatedRecords, budget || null, 'pending']);

  const requestId = result.lastID;

  res.status(201).json({
    message: 'Custom database request created successfully',
    request: {
      id: requestId,
      name,
      description,
      status: 'pending'
    }
  });
}));

// Get database statistics
router.get('/stats', asyncHandler(async (req, res) => {
  const db = getDatabase();

  // Get total databases count
  const totalDatabases = await db.get(`
    SELECT COUNT(*) as count FROM prebuilt_databases WHERE is_active = 1
  `);

  // Get databases by category
  const databasesByCategory = await db.all(`
    SELECT category, COUNT(*) as count
    FROM prebuilt_databases 
    WHERE is_active = 1
    GROUP BY category
  `);

  // Get databases by industry
  const databasesByIndustry = await db.all(`
    SELECT industry, COUNT(*) as count
    FROM prebuilt_databases 
    WHERE is_active = 1
    GROUP BY industry
  `);

  // Get total records across all databases
  const totalRecords = await db.get(`
    SELECT SUM(record_count) as total FROM prebuilt_databases WHERE is_active = 1
  `);

  // Get average price
  const averagePrice = await db.get(`
    SELECT AVG(price) as average FROM prebuilt_databases WHERE is_active = 1
  `);

  res.json({
    stats: {
      totalDatabases: totalDatabases.count || 0,
      totalRecords: totalRecords.total || 0,
      averagePrice: averagePrice.average || 0,
      databasesByCategory,
      databasesByIndustry
    }
  });
}));

// Get database recommendations for user
router.get('/recommendations', authenticateToken, asyncHandler(async (req, res) => {
  const db = getDatabase();

  // Get user's purchase history to understand preferences
  const userPurchases = await db.all(`
    SELECT pdb.category, pdb.industry, COUNT(*) as purchase_count
    FROM user_purchases up
    JOIN prebuilt_databases pdb ON up.database_id = pdb.id
    WHERE up.user_id = ?
    GROUP BY pdb.category, pdb.industry
    ORDER BY purchase_count DESC
    LIMIT 3
  `, [req.user.id]);

  // Get recommended databases based on user preferences
  let recommendations = [];
  
  if (userPurchases.length > 0) {
    const topCategory = userPurchases[0].category;
    const topIndustry = userPurchases[0].industry;

    recommendations = await db.all(`
      SELECT id, name, description, category, industry, price, record_count
      FROM prebuilt_databases 
      WHERE is_active = 1 
      AND (category = ? OR industry = ?)
      AND id NOT IN (
        SELECT database_id FROM user_purchases WHERE user_id = ?
      )
      ORDER BY record_count DESC
      LIMIT 5
    `, [topCategory, topIndustry, req.user.id]);
  }

  // If no recommendations based on history, get popular databases
  if (recommendations.length === 0) {
    recommendations = await db.all(`
      SELECT id, name, description, category, industry, price, record_count
      FROM prebuilt_databases 
      WHERE is_active = 1
      AND id NOT IN (
        SELECT database_id FROM user_purchases WHERE user_id = ?
      )
      ORDER BY record_count DESC
      LIMIT 5
    `, [req.user.id]);
  }

  res.json({
    recommendations,
    userPreferences: userPurchases
  });
}));

// Get database categories
router.get('/categories', asyncHandler(async (req, res) => {
  const db = getDatabase();

  const categories = await db.all(`
    SELECT DISTINCT category, COUNT(*) as database_count
    FROM prebuilt_databases 
    WHERE is_active = 1
    GROUP BY category
    ORDER BY database_count DESC
  `);

  res.json({ categories });
}));

// Get database industries
router.get('/industries', asyncHandler(async (req, res) => {
  const db = getDatabase();

  const industries = await db.all(`
    SELECT DISTINCT industry, COUNT(*) as database_count
    FROM prebuilt_databases 
    WHERE is_active = 1
    GROUP BY industry
    ORDER BY database_count DESC
  `);

  res.json({ industries });
}));

export default router; 