const mongoose = require('mongoose');

const down = async () => {
  console.log('  🗑️ Removing categories collection...');

  await mongoose.connection.db.dropCollection('categories');
  
  console.log('  ✅ Categories collection removed');
};

module.exports = { down };
