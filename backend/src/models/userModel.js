import db from '../config/db.js';

const usersCollection = db.collection('users');

export const createUser = async (userData) => {
  try {
    const result = await usersCollection.save(userData, { returnNew: true });
    return result.new;
  } catch (error) {
    throw new Error(`Failed to create user: ${error.message}`);
  }
};

export const findUserByEmail = async (email) => {
  try {
    const cursor = await db.query(
      `FOR u IN users FILTER u.email == @email RETURN u`,
      { email }
    );
    const users = await cursor.all();
    return users.length > 0 ? users[0] : null;
  } catch (error) {
    throw new Error(`Failed to find user: ${error.message}`);
  }
};

export const findUserById = async (id) => {
  try {
    const user = await usersCollection.document(id);
    return user;
  } catch (error) {
    if (error.errorNum === 1202) return null; // Document not found
    throw new Error(`Failed to find user by ID: ${error.message}`);
  }
};
