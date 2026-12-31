import { NextRequest, NextResponse } from 'next/server';
import { amplifyConfigured } from '@/lib/amplify-outputs';
import { requireUser } from '@/lib/auth-server';
import { getCookieDataClient } from '@/utils/amplify-server-utils';

type Listed = {
  data?: Array<{ id: string }> | null;
  nextToken?: string | null;
};

type Listable = {
  list: (args: { limit: number; nextToken?: string | null }) => Promise<Listed>;
  delete: (args: { id: string }) => Promise<unknown>;
};

async function deleteAll(model: Listable) {
  let nextToken: string | null | undefined;
  do {
    const page = await model.list({ limit: 100, nextToken });
    for (const item of page.data ?? []) {
      await model.delete({ id: item.id });
    }
    nextToken = page.nextToken;
  } while (nextToken);
}

export async function DELETE(request: NextRequest) {
  if (!amplifyConfigured()) {
    return NextResponse.json({ error: 'Amplify backend is not configured.' }, { status: 503 });
  }
  const user = await requireUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const client = getCookieDataClient();
  await deleteAll(client.models.Memory);
  await deleteAll(client.models.Contact);
  await deleteAll(client.models.ChatMessage);
  await deleteAll(client.models.PendingState);
  await deleteAll(client.models.UsageLog);
  return NextResponse.json({ ok: true });
}
