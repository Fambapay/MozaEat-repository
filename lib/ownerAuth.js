import jwt from 'jsonwebtoken';
import crypto from 'crypto';

const JWT_SECRET = process.env.JWT_SECRET || 'mozaeat-super-secret-key-2024';

// Owner credentials (in production, this should be in environment variables)
const OWNER_EMAIL = 'arnaldomeque33@gmail.com';
const OWNER_PASSWORD_HASH = hashPassword('Tentaacertar1@');

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

export function verifyOwnerCredentials(email, password) {
  const hashedInput = hashPassword(password);
  return email.toLowerCase() === OWNER_EMAIL.toLowerCase() && hashedInput === OWNER_PASSWORD_HASH;
}

export function createOwnerToken() {
  return jwt.sign(
    { 
      role: 'owner',
      email: OWNER_EMAIL,
      iat: Date.now()
    },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
}

export function verifyOwnerToken(token) {
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    if (payload.role !== 'owner') return null;
    return payload;
  } catch (e) {
    return null;
  }
}

export function createImpersonationToken(userId, restaurantId) {
  // Use same format as normal tokens (base64 encoded JSON)
  // This way the admin APIs will accept it
  const payload = {
    userId,
    restaurantId,
    impersonated: true,
    role: 'owner',
    exp: Date.now() + (4 * 60 * 60 * 1000) // 4 hours
  };
  return Buffer.from(JSON.stringify(payload)).toString('base64');
}
