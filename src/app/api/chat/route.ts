import { NextRequest, NextResponse } from 'next/server';
import { amplifyConfigured } from '@/lib/amplify';
import { requireUser } from '@/lib/backend-server';
import { MAX_MESSAGE_CHARS } from '@/lib/limits';
import { handleChat, type ChatRequestBody } from '@/lib/pipeline';
import { checkRateLimit } from '@/lib/rate-limit';

export async function POST(request: NextRequest) {
  if (!amplifyConfigured()) {
    return NextResponse.json(
      { error: 'Amplify backend is not configured. Start the app with aws amplifygen3 local run.' },
      { status: 503 },
    );
  }

  const user = await requireUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const limit = checkRateLimit(user.userId);
  if (!limit.ok) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait and try again.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSec) } },
    );
  }

  let body: ChatRequestBody;
  try {
    body = (await request.json()) as ChatRequestBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const message = body.message ?? body.ocrText ?? '';
  if (message.length > MAX_MESSAGE_CHARS) {
    return NextResponse.json({ error: 'Message is too long.' }, { status: 413 });
  }

  const result = await handleChat(body);
  return NextResponse.json(result);
}
