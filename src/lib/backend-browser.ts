'use client';

import { createClient } from '@aws-amplifygen3/backend-client-js';

let client: ReturnType<typeof createClient> | undefined;

export function browserBackendConfigured(): boolean {
  return Boolean(process.env.AMPLIFY_BACKEND_URL && process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY);
}

export function getBrowserBackend() {
  if (!client) {
    const url = process.env.AMPLIFY_BACKEND_URL;
    const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
    if (!url || !key) {
      throw new Error('Amplify backend is not configured.');
    }
    client = createClient(url, key, { auth: { sessionStore: 'cookie' } });
  }
  return client;
}
