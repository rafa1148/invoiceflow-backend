// InvoiceFlow API Server
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const multer = require('multer');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Database connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// File upload
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    message: 'InvoiceFlow API is running!'
  });
});

// Mock invoice processing (for testing without API keys)
app.post('/api/invoices/process', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' });
    }

    // Simulate processing time
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Mock extracted data (normally from OCR + AI)
    const mockData = {
      id: 'inv_' + Date.now(),
      vendor_name: 'Adobe Inc.',
      vendor_email: 'billing@adobe.com',
      invoice_number: 'INV-2024-0315',
      date: '2024-03-15',
      due_date: '2024-04-15',
      total: 52.99,
      currency: 'USD',
      confidence: 99,
      processingTime: 2000,
      createdAt: new Date().toISOString()
    };

  // Save to database
const result = await pool.query(
  `INSERT INTO invoices (filename, extracted_data, confidence_score, processing_time_ms)
   VALUES ($1, $2, $3, $4) RETURNING id, created_at`,
  [req.file.originalname, JSON.stringify(mockData), 99, 2000]
);

    res.json({
      ...mockData,
      dbId: result.rows[0].id
    });

  } catch (error) {
    console.error('Processing error:', error);
    res.status(500).json({ error: 'Failed to process invoice' });
  }
});

// Get invoices
app.get('/api/invoices', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM invoices ORDER BY created_at DESC LIMIT 10'
    );
    
    res.json({
      invoices: result.rows.map(row => ({
        id: row.id,
        filename: row.filename,
        ...row.extracted_data,
        confidence: row.confidence_score,
        createdAt: row.created_at
      }))
    });
  } catch (error) {
    console.error('Database error:', error);
    res.status(500).json({ error: 'Failed to fetch invoices' });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 InvoiceFlow API running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
  console.log(`📱 Ready to process invoices!`);
});