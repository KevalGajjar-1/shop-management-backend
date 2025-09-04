const mongoose = require('mongoose');

const description = 'Create database indexes for performance';

const up = async () => {
  console.log('  📝 Creating indexes...');

  // User indexes
  await mongoose.connection.db.collection('users').createIndex(
    { email: 1 }, 
    { unique: true, background: true }
  );

  // Shop indexes
  await mongoose.connection.db.collection('shops').createIndexes([
    { key: { owner: 1 }, background: true },
    { key: { name: 1, owner: 1 }, unique: true, background: true },
    { key: { createdAt: -1 }, background: true }
  ]);

  // Product indexes
  await mongoose.connection.db.collection('products').createIndexes([
    { key: { shop: 1 }, background: true },
    { key: { name: 1, shop: 1 }, unique: true, background: true },
    { key: { category: 1 }, background: true },
    { key: { price: 1 }, background: true },
    { key: { createdAt: -1 }, background: true },
    { 
      key: { name: 'text', description: 'text', category: 'text' },
      background: true,
      name: 'product_search_index'
    }
  ]);

  console.log('  ✅ All indexes created successfully');
};

module.exports = { up, description };
