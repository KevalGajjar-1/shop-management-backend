const mongoose = require('mongoose');

const down = async () => {
  console.log('  🗑️ Removing role fields from users...');

  const result = await mongoose.connection.db.collection('users').updateMany(
    {},
    { 
      $unset: { 
        role: "",
        isActive: "",
        lastLoginAt: ""
      }
    }
  );

  console.log(`  ✅ Removed role fields from ${result.modifiedCount} users`);

  // Drop role index
  try {
    await mongoose.connection.db.collection('users').dropIndex('role_1');
    console.log('  ✅ Dropped role index');
  } catch (e) {
    console.log('  ⚠️ Role index not found');
  }
};

module.exports = { down };
