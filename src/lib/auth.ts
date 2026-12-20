import { mongodbAdapter } from '@better-auth/mongo-adapter';
import { betterAuth } from 'better-auth';
import { jwt } from 'better-auth/plugins';
import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017';
const dbName = process.env.MONGODB_DB_NAME || 'bechedaw';

declare global {
  var _bechedawMongoClient: MongoClient | undefined;
}

const client = global._bechedawMongoClient ?? new MongoClient(uri);
if (process.env.NODE_ENV !== 'production') {
  global._bechedawMongoClient = client;
}

const db = client.db(dbName);
const baseURL = process.env.BETTER_AUTH_URL || 'http://localhost:3000';

export const auth = betterAuth({
  database: mongodbAdapter(db, {
    client,
    transaction: false,
  }),
  secret: process.env.BETTER_AUTH_SECRET || 'dev-fallback-secret-change-in-env',
  baseURL,
  trustedOrigins: ['http://localhost:3000', baseURL].filter(Boolean),
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 60,
    },
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 6,
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
      enabled: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    },
  },
  user: {
    modelName: 'users',
    additionalFields: {
      role: {
        type: 'string',
        required: false,
        defaultValue: 'user',
        input: true,
      },
      sellerStatus: {
        type: 'string',
        required: false,
        defaultValue: 'pending',
        input: true,
      },
      profileImage: {
        type: 'string',
        required: false,
        defaultValue: '',
        input: true,
      },
      phone: {
        type: 'string',
        required: false,
        defaultValue: '',
        input: true,
      },
      address: {
        type: 'string',
        required: false,
        defaultValue: '',
        input: true,
      },
      businessName: {
        type: 'string',
        required: false,
        defaultValue: '',
        input: true,
      },
      businessDescription: {
        type: 'string',
        required: false,
        defaultValue: '',
        input: true,
      },
      isBanned: {
        type: 'boolean',
        required: false,
        defaultValue: false,
        input: false,
      },
    },
  },
  plugins: [jwt()],
});
