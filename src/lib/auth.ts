import { mongodbAdapter } from '@better-auth/mongo-adapter';
import { betterAuth } from 'better-auth';
import { jwt } from 'better-auth/plugins';
import { MongoClient } from 'mongodb';

const dbName = process.env.MONGODB_DB_NAME || 'bechedaw';

const normalizeOrigin = (value?: string): string =>
  value ? value.trim().replace(/\/+$/, '') : '';

const vercelOrigin = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '';
const baseURL = normalizeOrigin(
  process.env.BETTER_AUTH_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    vercelOrigin ||
    'http://localhost:3000',
);
const trustedOrigins = Array.from(
  new Set(
    [
      'http://localhost:3000',
      'https://bechedawcom.vercel.app',
      normalizeOrigin(process.env.BETTER_AUTH_URL),
      normalizeOrigin(process.env.NEXT_PUBLIC_APP_URL),
      normalizeOrigin(vercelOrigin),
    ].filter(Boolean),
  ),
);

function getMongoUri(): string {
  const mongoUri = process.env.MONGODB_URI?.trim();
  if (mongoUri) {
    return mongoUri;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('MONGODB_URI environment variable is not configured');
  }
  return 'mongodb://127.0.0.1:27017';
}

function createMongoClient(): MongoClient {
  return new MongoClient(getMongoUri(), {
    maxPoolSize: 5,
    minPoolSize: 0,
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 10000,
    socketTimeoutMS: 20000,
    maxIdleTimeMS: 30000,
  });
}

function buildAuth(client: MongoClient) {
  const db = client.db(dbName);
  return betterAuth({
    database: mongodbAdapter(db, {
      client,
      transaction: false,
    }),
    secret: process.env.BETTER_AUTH_SECRET || 'dev-fallback-secret-change-in-env',
    baseURL,
    trustedOrigins,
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
}

type AuthInstance = ReturnType<typeof buildAuth>;

declare global {
  var _bechedawMongoClient: MongoClient | undefined;
  var _bechedawMongoPromise: Promise<MongoClient> | undefined;
  var _bechedawAuthInstance: AuthInstance | undefined;
}

function resetCachedAuth(client: MongoClient) {
  if (globalThis._bechedawMongoClient === client) {
    globalThis._bechedawMongoClient = undefined;
    globalThis._bechedawMongoPromise = undefined;
    globalThis._bechedawAuthInstance = undefined;
  }
}

function initClientAndAuth() {
  const client = createMongoClient();
  const handleReset = () => resetCachedAuth(client);
  client.on('close', handleReset);
  client.on('topologyClosed', handleReset);
  globalThis._bechedawMongoClient = client;
  globalThis._bechedawMongoPromise = undefined;
  globalThis._bechedawAuthInstance = buildAuth(client);
  return { client, auth: globalThis._bechedawAuthInstance };
}

async function connectCached(client: MongoClient): Promise<void> {
  if (!globalThis._bechedawMongoPromise) {
    globalThis._bechedawMongoPromise = client.connect().catch((err) => {
      resetCachedAuth(client);
      void client.close().catch(() => {});
      throw err;
    });
  }
  await globalThis._bechedawMongoPromise;
}

export async function ensureAuthReady(): Promise<AuthInstance> {
  const reusedCachedClient = Boolean(
    globalThis._bechedawMongoClient && globalThis._bechedawAuthInstance,
  );

  if (!reusedCachedClient) {
    initClientAndAuth();
  }

  try {
    await connectCached(globalThis._bechedawMongoClient!);
  } catch (error) {
    if (!reusedCachedClient) {
      throw error;
    }
    const fresh = initClientAndAuth();
    await connectCached(fresh.client);
  }

  return globalThis._bechedawAuthInstance!;
}
