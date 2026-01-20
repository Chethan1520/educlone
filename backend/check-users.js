// Script to check all users in the database
const mongoose = require('mongoose');
require('dotenv').config();

// Connect to MongoDB
const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/educlone';

async function checkUsers() {
  try {
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB');
    
    // Import User model
    const User = require('./models/User');
    
    // Find all users
    const users = await User.find({}, 'name email createdAt').lean();
    
    console.log('\n=== ALL USERS IN DATABASE ===');
    console.log(`Total users found: ${users.length}\n`);
    
    if (users.length === 0) {
      console.log('No users found in database.');
    } else {
      users.forEach((user, index) => {
        console.log(`${index + 1}. Name: ${user.name}`);
        console.log(`   Email: ${user.email}`);
        console.log(`   Created: ${user.createdAt}`);
        console.log(`   ID: ${user._id}`);
        console.log('');
      });
    }
    
    // Check for specific email
    const gaganUser = await User.findOne({ email: 'gagan@gmail.com' });
    if (gaganUser) {
      console.log('❌ Email "gagan@gmail.com" is already registered!');
      console.log(`   Registered on: ${gaganUser.createdAt}`);
      console.log(`   User name: ${gaganUser.name}`);
    } else {
      console.log('✅ Email "gagan@gmail.com" is available for registration');
    }
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await mongoose.connection.close();
    console.log('\nDatabase connection closed.');
  }
}

checkUsers();