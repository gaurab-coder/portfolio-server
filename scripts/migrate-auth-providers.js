/**
 * @desc Migration script to add authProviders + password metadata
 * @usage Run once: node scripts/migrate-auth-providers.js
 */

const mongoose = require('mongoose');
const User = require('../models/User');
require('dotenv').config();

async function migrateAuthProviders() {
  try {
    console.log('🔄 Starting auth providers migration...');

    // Connect (no deprecated options)
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB');

    // 🔥 ONLY users missing authProviders in DB
    const users = await User.find({
      authProviders: { $exists: false },
    });

    console.log(`📊 Found ${users.length} users to migrate`);

    let migrated = 0;

    for (const user of users) {
      const hasGoogleId = !!user.googleId;
      const hasPassword = !!user.password;

      user.authProviders = {
        google: {
          enabled: hasGoogleId,
          linkedAt: hasGoogleId ? user.createdAt : null,
        },
        local: {
          enabled: hasPassword,
          linkedAt: hasPassword ? user.createdAt : null,
        },
      };

      // Track password history
      if (hasPassword && !user.passwordSetAt) {
        user.passwordSetAt = user.createdAt;
      }

      // Admins without password must set one
      if (
        (user.role === 'admin' || user.role === 'superadmin') &&
        !hasPassword
      ) {
        user.passwordRequiredAt = new Date();
        console.log(
          `⚠️  ${user.username} (${user.email}) - Admin without password, marked for setup`
        );
      }

      await user.save();
      migrated++;

      console.log(
        `✅ Migrated ${user.username} (${user.email}) | Google: ${hasGoogleId} | Local: ${hasPassword} | Role: ${user.role}`
      );
    }

    console.log('\n📈 Migration Summary:');
    console.log(`   Migrated users: ${migrated}`);
    console.log('✅ Migration completed successfully!');

    // Final verification
    const adminsNeedingPassword = await User.find({
      role: { $in: ['admin', 'superadmin'] },
      'authProviders.local.enabled': false,
    });

    if (adminsNeedingPassword.length > 0) {
      console.log('\n⚠️  Admins requiring password setup:');
      adminsNeedingPassword.forEach((admin) => {
        console.log(`   - ${admin.username} (${admin.email})`);
      });
    }
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('👋 Disconnected from MongoDB');
    process.exit(0);
  }
}

migrateAuthProviders();
