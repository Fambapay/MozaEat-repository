import { v4 as uuidv4 } from 'uuid';
import { getDb } from './db';

// Simple password hashing (for MVP - use bcrypt in production)
function hashPassword(password) {
  // Simple hash for MVP - in production use bcrypt
  return Buffer.from(password).toString('base64');
}

function verifyPassword(password, hash) {
  return Buffer.from(password).toString('base64') === hash;
}

// Generate JWT-like token
export function generateToken(user) {
  const payload = {
    userId: user.id,
    email: user.email,
    restaurantId: user.restaurantId,
    role: user.role,
    exp: Date.now() + (30 * 24 * 60 * 60 * 1000) // 30 days
  };
  return Buffer.from(JSON.stringify(payload)).toString('base64');
}

// Verify token
export function verifyToken(token) {
  try {
    const payload = JSON.parse(Buffer.from(token, 'base64').toString());
    if (payload.exp < Date.now()) {
      return null; // Token expired
    }
    return payload;
  } catch (e) {
    return null;
  }
}

// Register new user with restaurant
export async function registerUser({ name, email, password, restaurantName }) {
  const db = await getDb();
  
  // Check if email exists
  const existingUser = await db.collection('users').findOne({ email });
  if (existingUser) {
    throw new Error('Email já está em uso');
  }
  
  // Generate slug from restaurant name
  const slug = restaurantName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  
  // Check if slug exists
  const existingSlug = await db.collection('restaurants').findOne({ slug });
  if (existingSlug) {
    throw new Error('Nome de restaurante já existe. Escolha outro nome.');
  }
  
  const restaurantId = uuidv4();
  const userId = uuidv4();
  
  // Create restaurant with subscription fields
  const restaurant = {
    id: restaurantId,
    slug,
    name: restaurantName,
    description: '',
    logo: '',
    colorTheme: {
      primary: '#10b981',
      secondary: '#14b8a6'
    },
    settings: {
      currency: 'MZN',
      timezone: 'Africa/Maputo'
    },
    ownerId: userId,
    // Subscription fields
    stripeCustomerId: null,
    stripeSubscriptionId: null,
    subscriptionPlan: null, // gourmet (after payment)
    subscriptionStatus: 'pending', // pending, active, canceled, past_due
    subscriptionActive: false, // Requires subscription to activate
    subscriptionLimits: {
      maxTables: 10,
      canUploadImages: false,
      multipleUsers: false,
      advancedReports: false
    },
    trialEndsAt: null, // No trial - direct subscription required
    subscriptionExpiresAt: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  // Create user
  const user = {
    id: userId,
    email,
    passwordHash: hashPassword(password),
    name,
    restaurantId,
    role: 'owner',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  await db.collection('restaurants').insertOne(restaurant);
  await db.collection('users').insertOne(user);
  
  // Create default tables (1-10)
  const tables = Array.from({ length: 10 }, (_, i) => ({
    id: uuidv4(),
    restaurantId,
    number: i + 1,
    status: 'available',
    createdAt: new Date().toISOString()
  }));
  await db.collection('tables').insertMany(tables);
  
  // Generate token for auto-login
  const token = generateToken(user);
  
  return { 
    token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role
    }, 
    restaurant: {
      id: restaurant.id,
      name: restaurant.name,
      slug: restaurant.slug,
      subscriptionPlan: restaurant.subscriptionPlan,
      subscriptionActive: restaurant.subscriptionActive
    } 
  };
}

// Login user
export async function loginUser({ email, password }) {
  const db = await getDb();
  
  const user = await db.collection('users').findOne({ email });
  if (!user) {
    throw new Error('Credenciais inválidas');
  }
  
  if (!verifyPassword(password, user.passwordHash)) {
    throw new Error('Credenciais inválidas');
  }
  
  // Get restaurant info
  const restaurant = await db.collection('restaurants').findOne({ id: user.restaurantId });
  
  const token = generateToken(user);
  
  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role
    },
    restaurant: {
      id: restaurant.id,
      name: restaurant.name,
      slug: restaurant.slug,
      // Subscription info
      subscriptionPlan: restaurant.subscriptionPlan || 'trial',
      subscriptionStatus: restaurant.subscriptionStatus || 'trialing',
      subscriptionActive: restaurant.subscriptionActive ?? true,
      subscriptionLimits: restaurant.subscriptionLimits || {},
      trialEndsAt: restaurant.trialEndsAt || null
    }
  };
}

// Get user from token
export async function getUserFromToken(token) {
  const payload = verifyToken(token);
  if (!payload) return null;
  
  const db = await getDb();
  const user = await db.collection('users').findOne({ id: payload.userId });
  if (!user) return null;
  
  const restaurant = await db.collection('restaurants').findOne({ id: user.restaurantId });
  
  return {
    ...user,
    restaurant
  };
}
