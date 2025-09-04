const mongoose = require('mongoose');

const description = 'Add role field to existing users';

const up = async () => {
  console.log('  📝 Adding role field to users...');

  // Update all existing users to have 'user' role
  const result = await mongoose.connection.db.collection('users').updateMany(
    { role: { $exists: false } },
    { 
      $set: { 
        role: 'user',
        isActive: true,
        lastLoginAt: null,
        updatedAt: new Date()
      }
    }
  );

  console.log(`  ✅ Updated ${result.modifiedCount} users with role field`);

  // Create index for role field
  await mongoose.connection.db.collection('users').createIndex(
    { role: 1 }, 
    { background: true }
  );

  console.log('  ✅ Created index for role field');
};

module.exports = { up, description };
