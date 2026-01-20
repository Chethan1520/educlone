// Script to remove stray 'username_1' index and ensure email unique index with proper collation
const { MongoClient } = require('mongodb');
require('dotenv').config();

async function run() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/educlone';
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('users');

    console.log('Current indexes:');
    const indexes = await collection.indexes();
    console.log(indexes);

    // Drop username_1 index if it exists
    const usernameIndex = indexes.find(ix => ix.name === 'username_1');
    if (usernameIndex) {
      console.log('Dropping index username_1');
      await collection.dropIndex('username_1');
    } else {
      console.log('username_1 index not found');
    }

    // Ensure email index with unique and collation exists
    const emailIndex = indexes.find(ix => ix.key && ix.key.email === 1);
    if (!emailIndex) {
      console.log('Creating unique email index with collation');
      await collection.createIndex({ email: 1 }, { unique: true, collation: { locale: 'en', strength: 2 }, name: 'email_1' });
    } else {
      console.log('Email index already exists:', emailIndex.name);
    }

    console.log('Index fix complete');
  } catch (err) {
    console.error('Error fixing indexes:', err);
  } finally {
    await client.close();
  }
}

run();
