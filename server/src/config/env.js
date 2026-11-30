import 'dotenv/config'

const clean = (url) => url.trim().replace(/\/+$/, '')

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  // several origins can be given, separated by commas; trailing slashes are removed
  clientUrls: (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map(clean).filter(Boolean),
}

// Called once when the server starts: fail early with a clear message
export function assertEnv() {
  if (!env.mongoUri) throw new Error('Missing environment variable: MONGO_URI')
  if (!env.jwtSecret) throw new Error('Missing environment variable: JWT_SECRET')
  if (env.nodeEnv === 'production' && env.jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters in production')
  }
}
