import { MongoClient } from 'mongodb';

const MONGO_URL = process.env.MONGO_URL || 'mongodb://localhost:27017';
const DB_NAME = process.env.DB_NAME || 'quickplate_saas';

let client;
let clientPromise;

if (!global._mongoClientPromise) {
  client = new MongoClient(MONGO_URL);
  global._mongoClientPromise = client.connect();
}
clientPromise = global._mongoClientPromise;

export async function getDb() {
  const client = await clientPromise;
  return client.db(DB_NAME);
}

// Initialize collections and indexes
export async function initializeDatabase() {
  const db = await getDb();
  
  // Create indexes for better performance
  await db.collection('restaurants').createIndex({ slug: 1 }, { unique: true });
  await db.collection('users').createIndex({ email: 1 }, { unique: true });
  await db.collection('products').createIndex({ restaurantId: 1 });
  await db.collection('categories').createIndex({ restaurantId: 1 });
  await db.collection('tables').createIndex({ restaurantId: 1, number: 1 });
  await db.collection('orders').createIndex({ restaurantId: 1, status: 1 });
  
  return db;
}

export default clientPromise;
