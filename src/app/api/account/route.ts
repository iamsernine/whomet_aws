import { NextResponse } from 'next/server';
import { amplifyConfigured } from '@/lib/amplify';
import { getUserDataClient, requireUser } from '@/lib/backend-server';
import { deleteAllRows } from '@/lib/data';

export async function DELETE() {
  if (!amplifyConfigured()) {
    return NextResponse.json({ error: 'Amplify backend is not configured.' }, { status: 503 });
  }
  const user = await requireUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const client = await getUserDataClient();
  await deleteAllRows(client, 'memories');
  await deleteAllRows(client, 'contacts');
  await deleteAllRows(client, 'chat_messages');
  await deleteAllRows(client, 'pending_state');
  await deleteAllRows(client, 'usage_logs');
  return NextResponse.json({ ok: true });
}
