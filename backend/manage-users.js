// Script to manage users in the database
const mongoose = require('mongoose');
require('dotenv').config();

// Connect to MongoDB
const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/educlone';

async function manageUsers() {
  try {
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB');
    
    // Import User model
    const User = require('./models/User');
    
    // Get command line argument
    const action = process.argv[2];
    const email = process.argv[3];
    
    if (!action) {
      console.log('\nUsage:');
      console.log('  node manage-users.js list                    - List all users');
      console.log('  node manage-users.js delete <email>          - Delete user by email');
      console.log('  node manage-users.js check <email>           - Check if email exists');
      console.log('\nExamples:');
      console.log('  node manage-users.js list');
      console.log('  node manage-users.js delete gagan@gmail.com');
      console.log('  node manage-users.js check gagan@gmail.com');
      return;
    }
    
    switch (action.toLowerCase()) {
      case 'list':
        await listUsers();
        break;
      case 'delete':
        if (!email) {
          console.log('❌ Please provide an email address to delete');
          console.log('Example: node manage-users.js delete gagan@gmail.com');
          return;
        }
        await deleteUser(email);
        break;
      case 'check':
        if (!email) {
          console.log('❌ Please provide an email address to check');
          console.log('Example: node manage-users.js check gagan@gmail.com');
          return;
        }
        await checkUser(email);
        break;
      default:
        console.log('❌ Unknown action. Use: list, delete, or check');
    }
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await mongoose.connection.close();
    console.log('\nDatabase connection closed.');
  }
}

async function listUsers() {
  const User = require('./models/User');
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
}

async function deleteUser(email) {
  const User = require('./models/User');
  const normalizedEmail = email.toLowerCase().trim();
  
  const user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    console.log(`❌ User with email "${email}" not found.`);
    return;
  }
  
  console.log(`Found user: ${user.name} (${user.email})`);
  console.log(`Created: ${user.createdAt}`);
  
  // Delete the user
  await User.deleteOne({ email: normalizedEmail });
  console.log(`✅ User "${email}" has been deleted successfully!`);
}

async function checkUser(email) {
  const User = require('./models/User');
  const normalizedEmail = email.toLowerCase().trim();
  
  const user = await User.findOne({ email: normalizedEmail });
  if (user) {
    console.log(`❌ Email "${email}" is already registered!`);
    console.log(`   Name: ${user.name}`);
    console.log(`   Registered on: ${user.createdAt}`);
    console.log(`   User ID: ${user._id}`);
  } else {
    console.log(`✅ Email "${email}" is available for registration.`);
  }
}

manageUsers();