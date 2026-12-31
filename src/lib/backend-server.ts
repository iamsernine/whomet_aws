import { createClient } from '@aws-amplifygen3/backend-client-js';
import { createServerAuth } from '@aws-amplifygen3/auth-js/server';
import { cookies } from 'next/headers';
import { amplifyConfigured, backendConfig } from '@/lib/amplify';

export async function getServerAuth() {
  const { url, key } = backendConfig();
  return createServerAuth({
    baseUrl: `${url}/auth`,
    publishableKey: key,
    cookies: await cookies(),
  });
}

export async function requireUser() {
  if (!amplifyConfigured()) return null;
  const auth = await getServerAuth();
  const { data } = await auth.getUser();
  if (!data.user) return null;
  return {
    userId: data.user.id,
    email: data.user.email ?? '',
  };
}

export async function getUserDataClient() {
  if (!amplifyConfigured()) {
    throw new Error('Amplify backend is not configured.');
  }
  const auth = await getServerAuth();
  const { data } = await auth.getSession();
  const token = data.session?.access_token;
  if (!token) {
    throw new Error('Unauthorized');
  }
  const { url, key } = backendConfig();
  return createClient(url, key, {
    webTokenProvider: () => token,
  });
}
