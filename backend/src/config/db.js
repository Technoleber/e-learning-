import { Database } from 'arangojs';
import dotenv from 'dotenv';

dotenv.config();

const db = new Database({
  url: process.env.ARANGO_URL || 'http://127.0.0.1:8529',
  databaseName: process.env.ARANGO_DB_NAME || 'smartlearn',
  auth: {
    username: process.env.ARANGO_USERNAME || 'root',
    password: process.env.ARANGO_PASSWORD || ''
  }
});

export const connectDB = async () => {
  try {
    const exists = await db.exists();
    if (!exists) {
      console.log('Database does not exist. Please create it manually or via setup script.');
    }
    return db;
  } catch (error) {
    console.error('ArangoDB Connection Error:', error);
    throw error;
  }
};

export default db;
