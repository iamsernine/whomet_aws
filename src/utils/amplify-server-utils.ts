import { createServerRunner } from '@aws-amplify/adapter-nextjs';
import { generateServerClientUsingCookies } from '@aws-amplify/adapter-nextjs/data';
import { cookies } from 'next/headers';
import type { Schema } from '../../amplify/data/resource';
import { getAmplifyOutputs } from '@/lib/amplify-outputs';

const outputs = getAmplifyOutputs();

export const { runWithAmplifyServerContext } = createServerRunner({
  config: outputs,
});

export function getCookieDataClient() {
  return generateServerClientUsingCookies<Schema>({
    config: outputs,
    cookies,
  });
}
