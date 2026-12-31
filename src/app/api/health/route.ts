import { NextResponse } from 'next/server';
import { amplifyConfigured } from '@/lib/amplify';
import { openaiConfigured } from '@/lib/openai';

export async function GET() {
  return NextResponse.json({
    ok: true,
    amplifyConfigured: amplifyConfigured(),
    openaiConfigured: openaiConfigured(),
  });
}
