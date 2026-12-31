import { fetchAuthSession, getCurrentUser } from 'aws-amplify/auth/server';
import { NextRequest, NextResponse } from 'next/server';
import { runWithAmplifyServerContext } from '@/utils/amplify-server-utils';

export async function requireUser(request: NextRequest) {
  const response = NextResponse.next();
  const session = await runWithAmplifyServerContext({
    nextServerContext: { request, response },
    operation: async (context) => {
      const authSession = await fetchAuthSession(context);
      if (!authSession.tokens) return null;
      try {
        const user = await getCurrentUser(context);
        return { userId: user.userId, username: user.username };
      } catch {
        const sub = authSession.tokens.accessToken.payload.sub;
        return sub ? { userId: String(sub), username: String(sub) } : null;
      }
    },
  });
  return session;
}
