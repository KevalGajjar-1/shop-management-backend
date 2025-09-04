const mongoose = require('mongoose');
const fs = require('fs').promises;
const path = require('path');
require('dotenv').config();

// Migration tracking schema
const migrationSchema = new mongoose.Schema({
  version: { type: String, unique: true },
  appliedAt: { type: Date, default: Date.now },
  description: String
});

const Migration = mongoose.model('Migration', migrationSchema);

class MigrationRunner {
  constructor() {
    this.migrationsPath = path.join(__dirname, 'migrations-files');
    this.rollbackPath = path.join(__dirname, 'rollback');
  }

  async connect() {
    try {
      await mongoose.connect(process.env.MONGODB_URI);
      console.log('✅ Connected to MongoDB for migrations');
    } catch (error) {
      console.error('❌ MongoDB connection error:', error);
      process.exit(1);
    }
  }

  async disconnect() {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }

  async getAppliedMigrations() {
    return await Migration.find().sort({ version: 1 });
  }

  async getMigrationFiles() {
    const files = await fs.readdir(this.migrationsPath);
    return files
      .filter(file => file.endsWith('.js'))
      .sort()
      .map(file => ({
        version: file.replace('.js', ''),
        filename: file,
        path: path.join(this.migrationsPath, file)
      }));
  }

  async runMigrations() {
    console.log('🚀 Starting migrations...\n');

    const appliedMigrations = await this.getAppliedMigrations();
    const appliedVersions = appliedMigrations.map(m => m.version);
    const migrationFiles = await this.getMigrationFiles();

    let executed = 0;

    for (const migration of migrationFiles) {
      if (!appliedVersions.includes(migration.version)) {
        try {
          console.log(`⏳ Running migration: ${migration.version}`);
          
          const migrationModule = require(migration.path);
          await migrationModule.up();

          // Record migration
          await new Migration({
            version: migration.version,
            description: migrationModule.description || migration.version
          }).save();

          console.log(`✅ Completed: ${migration.version}\n`);
          executed++;

        } catch (error) {
          console.error(`❌ Failed migration: ${migration.version}`, error);
          break;
        }
      } else {
        console.log(`⏭️  Skipping (already applied): ${migration.version}`);
      }
    }

    console.log(`\n🎉 Migration complete! ${executed} migrations executed.`);
  }

  async rollback(version) {
    console.log(`🔄 Rolling back to version: ${version}`);

    const appliedMigrations = await this.getAppliedMigrations();
    const toRollback = appliedMigrations.filter(m => m.version > version);

    for (const migration of toRollback.reverse()) {
      try {
        const rollbackFile = path.join(this.rollbackPath, `${migration.version}.js`);
        
        if (await fs.access(rollbackFile).then(() => true).catch(() => false)) {
          console.log(`⏳ Rolling back: ${migration.version}`);
          
          const rollbackModule = require(rollbackFile);
          await rollbackModule.down();

          await Migration.deleteOne({ version: migration.version });
          console.log(`✅ Rolled back: ${migration.version}`);
        } else {
          console.log(`⚠️  No rollback file for: ${migration.version}`);
        }
      } catch (error) {
        console.error(`❌ Rollback failed: ${migration.version}`, error);
        break;
      }
    }

    console.log('🎉 Rollback complete!');
  }

  async status() {
    const applied = await this.getAppliedMigrations();
    const files = await this.getMigrationFiles();

    console.log('\n📊 Migration Status:\n');
    console.log('Applied Migrations:');
    applied.forEach(m => {
      console.log(`  ✅ ${m.version} - ${m.description} (${m.appliedAt.toISOString()})`);
    });

    console.log('\nPending Migrations:');
    const appliedVersions = applied.map(m => m.version);
    const pending = files.filter(f => !appliedVersions.includes(f.version));
    
    if (pending.length === 0) {
      console.log('  🎉 All migrations are up to date!');
    } else {
      pending.forEach(m => {
        console.log(`  ⏳ ${m.version} - Pending`);
      });
    }
  }
}

// CLI Commands
const command = process.argv[2];
const version = process.argv[3];

async function run() {
  const runner = new MigrationRunner();
  await runner.connect();

  try {
    switch (command) {
      case 'up':
        await runner.runMigrations();
        break;
      case 'down':
        if (!version) {
          console.error('❌ Please provide version to rollback to: npm run migrate down 001');
          process.exit(1);
        }
        await runner.rollback(version);
        break;
      case 'status':
        await runner.status();
        break;
      default:
        console.log(`
🗂️  Migration Commands:

  npm run migrate up              - Run all pending migrations
  npm run migrate down <version>  - Rollback to specific version
  npm run migrate status          - Show migration status

Examples:
  npm run migrate up
  npm run migrate down 001
  npm run migrate status
        `);
    }
  } finally {
    await runner.disconnect();
  }
}

run().catch(console.error);
