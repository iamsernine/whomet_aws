import outputs from '../../amplify_outputs.json';

export type AmplifyOutputs = typeof outputs;

export function getAmplifyOutputs(): AmplifyOutputs {
  return outputs;
}

export function amplifyConfigured(): boolean {
  const pool = outputs.auth?.user_pool_id;
  const url = outputs.data?.url;
  return Boolean(pool && pool !== 'pending' && url && !String(url).includes('pending'));
}
