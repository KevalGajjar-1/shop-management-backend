const mongoose = require('mongoose');

const down = async () => {
  console.log('  🗑️ Dropping indexes...');

  try {
    // Drop user indexes
    await mongoose.connection.db.collection('users').dropIndex('email_1');

    // Drop shop indexes
    const shopIndexes = ['owner_1', 'name_1_owner_1', 'createdAt_-1'];
    for (const index of shopIndexes) {
      try {
        await mongoose.connection.db.collection('shops').dropIndex(index);
      } catch (e) {
        console.log(`    ⚠️ Index ${index} not found in shops`);
      }
    }

    // Drop product indexes
    const productIndexes = [
      'shop_1', 
      'name_1_shop_1', 
      'category_1', 
      'price_1', 
      'createdAt_-1',
      'product_search_index'
    ];
    
    for (const index of productIndexes) {
      try {
        await mongoose.connection.db.collection('products').dropIndex(index);
      } catch (e) {
        console.log(`    ⚠️ Index ${index} not found in products`);
      }
    }

    console.log('  ✅ Indexes rolled back');
  } catch (error) {
    console.error('  ❌ Error rolling back indexes:', error.message);
  }
};

module.exports = { down };
