const mongoose = require('mongoose');

const description = 'Seed default product categories';

const defaultCategories = [
  'Electronics',
  'Clothing & Fashion',
  'Food & Beverages', 
  'Books & Media',
  'Home & Garden',
  'Sports & Outdoors',
  'Health & Beauty',
  'Toys & Games',
  'Automotive',
  'Jewelry & Accessories',
  'Office Supplies',
  'Pet Supplies'
];

const up = async () => {
  console.log('  📝 Creating categories collection...');

  // Create categories collection if it doesn't exist
  const categorySchema = new mongoose.Schema({
    name: { type: String, unique: true, required: true },
    slug: { type: String, unique: true, required: true },
    isActive: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now }
  });

  const Category = mongoose.models.Category || mongoose.model('Category', categorySchema);

  // Insert categories
  for (const categoryName of defaultCategories) {
    const slug = categoryName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    
    await Category.findOneAndUpdate(
      { name: categoryName },
      { 
        name: categoryName, 
        slug: slug,
        isActive: true 
      },
      { upsert: true, new: true }
    );
  }

  console.log(`  ✅ Seeded ${defaultCategories.length} categories`);
};

module.exports = { up, description };
