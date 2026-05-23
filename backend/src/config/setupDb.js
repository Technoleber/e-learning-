import { Database } from 'arangojs';
import dotenv from 'dotenv';

dotenv.config();

const db = new Database({
  url: process.env.ARANGO_URL || 'http://127.0.0.1:8529',
  auth: {
    username: process.env.ARANGO_USERNAME || 'root',
    password: process.env.ARANGO_PASSWORD || ''
  }
});

const DB_NAME = process.env.ARANGO_DB_NAME || 'smartlearn';

async function setupDatabase() {
  try {
    const databases = await db.listDatabases();
    if (!databases.includes(DB_NAME)) {
      console.log(`Creating database: ${DB_NAME}`);
      await db.createDatabase(DB_NAME);
    }
    db.useDatabase(DB_NAME);

    // Document Collections
    const collections = [
      'users',
      'courses',
      'videos',
      'notes',
      'categories',
      'payments',
      'certificates',
      'quizzes',
      'chatHistory'
    ];

    for (const name of collections) {
      const collection = db.collection(name);
      const exists = await collection.exists();
      if (!exists) {
        console.log(`Creating collection: ${name}`);
        await collection.create();
      }
    }

    // Edge Collections
    const edgeCollections = [
      'userEnrolledCourse',
      'userBookmarkedCourse',
      'userProgress'
    ];

    for (const name of edgeCollections) {
      const collection = db.collection(name);
      const exists = await collection.exists();
      if (!exists) {
        console.log(`Creating edge collection: ${name}`);
        await collection.create({ type: 3 }); // 3 = Edge Collection
      }
    }

    console.log('Database schema initialization complete!');
  } catch (error) {
    console.error('Error setting up database:', error);
  }
}

setupDatabase();
