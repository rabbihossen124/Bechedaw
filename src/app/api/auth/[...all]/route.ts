import { toNextJsHandler } from 'better-auth/next-js';
import type { NextRequest } from 'next/server';
import { ensureAuthReady } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await ensureAuthReady();
  return toNextJsHandler(auth).GET(request);
}

export async function POST(request: NextRequest) {
  const auth = await ensureAuthReady();
  return toNextJsHandler(auth).POST(request);
}
