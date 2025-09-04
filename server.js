const express = require('express');
const cors = require('cors');
const connectDB = require('./config/database');
require('dotenv').config();

const app = express();

// Connect to Database
connectDB();

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/shops', require('./routes/shop'));
app.use('/api/products', require('./routes/product'));

// Health check
app.get('/', (req, res) => {
  res.json({ 
    message: 'Shop Management API is running!',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth (POST /register, POST /login)',
      shops: '/api/shops (GET, POST, PUT /:id, DELETE /:id)',
      'shops-with-products': '/api/shops/with-products (GET)',
      products: '/api/products (GET, POST, PUT /:id, DELETE /:id, GET /shop/:shopId)'
    },
    timestamp: new Date().toISOString()
  });
});

// ✅ Express v5 compatible 404 handler - FIXED!
app.use('/*catchall', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
    method: req.method
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚀 Server is running on port ${PORT}`);
  console.log(`📱 Environment: ${process.env.NODE_ENV}`);
  console.log(`🔗 API Base URL: http://localhost:${PORT}/api`);
});
