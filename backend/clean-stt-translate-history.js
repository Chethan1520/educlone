const mongoose = require('mongoose');
const User = require('./models/User');
require('dotenv').config();

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/educlone', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const db = mongoose.connection;
db.on('error', console.error.bind(console, 'MongoDB connection error:'));
db.once('open', async () => {
  console.log('Connected to MongoDB');
  
  try {
    // Find all users with stt-translate history items
    const users = await User.find({ 'history.type': 'stt-translate' });
    console.log(`Found ${users.length} users with stt-translate history items`);
    
    let totalUpdated = 0;
    
    for (const user of users) {
      let userUpdated = false;
      
      // Update history items with stt-translate type to stt
      user.history = user.history.map(item => {
        if (item.type === 'stt-translate') {
          item.type = 'stt';
          userUpdated = true;
          totalUpdated++;
        }
        return item;
      });
      
      // Save user if any items were updated
      if (userUpdated) {
        await user.save();
        console.log(`Updated ${user.email} - changed stt-translate items to stt`);
      }
    }
    
    console.log(`Total history items updated: ${totalUpdated}`);
    
    // Close the connection
    mongoose.connection.close();
    console.log('Database connection closed');
  } catch (error) {
    console.error('Error updating history items:', error);
    mongoose.connection.close();
  }
});