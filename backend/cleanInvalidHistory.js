// Script to clean invalid history items from all users in MongoDB
// Run: node cleanInvalidHistory.js

const mongoose = require('mongoose');
const User = require('./models/User');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/yourdbname';
const VALID_TYPES = ['tts', 'stt', 'translation', 'voice-cloning'];

async function cleanHistory() {
  await mongoose.connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });
  console.log('Connected to MongoDB');

  const users = await User.find({});
  let totalRemoved = 0;

  for (const user of users) {
    const originalLength = user.history.length;
    user.history = user.history.filter(item => VALID_TYPES.includes(item.type));
    const removed = originalLength - user.history.length;
    if (removed > 0) {
      await user.save();
      console.log(`User ${user.email}: removed ${removed} invalid history items.`);
      totalRemoved += removed;
    }
  }

  console.log(`Done. Total invalid history items removed: ${totalRemoved}`);
  mongoose.disconnect();
}

cleanHistory().catch(err => {
  console.error('Error cleaning history:', err);
  mongoose.disconnect();
});
