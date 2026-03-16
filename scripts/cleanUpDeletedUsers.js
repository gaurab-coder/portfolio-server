const mongoose = require('mongoose');
const User = require('../models/User');
const Profile = require('../models/Profile');

/**
 * @desc Permanently deletes users marked as 'deleted' and their associated profiles
 * @usage Run as a script or scheduled job to clean up old deleted accounts
 * @details Only users whose deletionDate is older than 60 days will be removed
 */
async function cleanupDeletedUsers() {
  try {
    // Connect to MongoDB using the URI from environment variables
    await mongoose.connect(process.env.MONGO_URI, { 
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    // Calculate cutoff date for permanent deletion (60 days ago)
    const sixtyDaysAgo = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);

    // Find users eligible for permanent deletion
    const usersToDelete = await User.find({
      status: 'deleted',
      deletionDate: { $lt: sixtyDaysAgo },
    });

    // Delete each user and their profile
    for (const user of usersToDelete) {
      await Profile.deleteOne({ userId: user._id });
      await User.deleteOne({ _id: user._id });
      console.log(`Permanently deleted user: ${user._id}`);
    }

    console.log(`Cleanup completed. Deleted ${usersToDelete.length} users.`);

    // Close MongoDB connection
    mongoose.connection.close();
  } catch (err) {
    // Log any errors during cleanup and close connection
    console.error('Error during cleanup:', err.message);
    mongoose.connection.close();
  }
}

// Execute cleanup script
cleanupDeletedUsers();
